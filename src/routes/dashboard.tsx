import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  ProposalStatusBadge,
  WorkflowStepStatusBadge,
} from '~/components/StatusBadge'
import { fetchProposals } from '~/server/proposals'
import { fetchRfps } from '~/server/rfps'
import { fetchEscalations, createEscalation } from '~/server/escalations'
import type { Proposal, RFP, Escalation } from '~/lib/types'

export const Route = createFileRoute('/dashboard')({
  loader: async () => {
    const [proposals, rfps, escalations] = await Promise.all([
      fetchProposals(),
      fetchRfps(),
      fetchEscalations(),
    ])
    return { proposals, rfps, escalations }
  },
  component: Dashboard,
})

function computeStats(
  proposals: Proposal[],
  rfps: RFP[],
  escalations: Escalation[],
) {
  const now = Date.now()
  const openRfps = rfps.filter((r) => r.status === 'open')
  const activeProposals = proposals.filter(
    (p) => p.status !== 'approved' && p.status !== 'rejected',
  )
  const inWorkflow = proposals.filter((p) => p.status === 'in_workflow')
  const approvedProposals = proposals.filter((p) => p.status === 'approved')

  const overdueSla = proposals.filter(
    (p) =>
      p.status === 'in_workflow' &&
      new Date(p.sla.dueDate).getTime() < now,
  )
  const warningSla = proposals.filter(
    (p) =>
      p.status === 'in_workflow' &&
      new Date(p.sla.dueDate).getTime() >= now &&
      new Date(p.sla.dueDate).getTime() - now < 3 * 24 * 60 * 60 * 1000,
  )

  const openEscalations = escalations.filter(
    (e) => e.status === 'open' || e.status === 'acknowledged',
  )

  const completionRate =
    proposals.length > 0
      ? Math.round((approvedProposals.length / proposals.length) * 100)
      : 0

  const nearestDeadline = openRfps.reduce<string | null>((nearest, rfp) => {
    if (!nearest) return rfp.deadline
    return new Date(rfp.deadline) < new Date(nearest) ? rfp.deadline : nearest
  }, null)

  const nearestDays = nearestDeadline
    ? Math.max(
        0,
        Math.ceil(
          (new Date(nearestDeadline).getTime() - now) / (1000 * 60 * 60 * 24),
        ),
      )
    : null

  return {
    openRfps,
    activeProposals,
    inWorkflow,
    approvedProposals,
    overdueSla,
    warningSla,
    openEscalations,
    completionRate,
    nearestDays,
  }
}

function getDepartmentLoad(proposals: Proposal[]) {
  const deptMap = new Map<
    string,
    { pending: number; totalDays: number; completed: number; overdue: boolean }
  >()

  for (const p of proposals) {
    if (p.status !== 'in_workflow') continue
    for (const step of p.workflowSteps) {
      const dept = step.department
      const entry = deptMap.get(dept) || {
        pending: 0,
        totalDays: 0,
        completed: 0,
        overdue: false,
      }

      if (step.status === 'in_progress') {
        entry.pending++
        if (step.startedAt) {
          const elapsed = Math.ceil(
            (Date.now() - new Date(step.startedAt).getTime()) /
              (1000 * 60 * 60 * 24),
          )
          if (elapsed > 3) entry.overdue = true
        }
      }
      if (step.status === 'approved' && step.startedAt && step.completedAt) {
        entry.completed++
        entry.totalDays += Math.max(
          1,
          Math.ceil(
            (new Date(step.completedAt).getTime() -
              new Date(step.startedAt).getTime()) /
              (1000 * 60 * 60 * 24),
          ),
        )
      }
      deptMap.set(dept, entry)
    }
  }

  return Array.from(deptMap.entries()).map(([dept, data]) => ({
    department: dept,
    ...data,
    avgDays: data.completed > 0 ? (data.totalDays / data.completed).toFixed(1) : '-',
  }))
}

function getAlerts(proposals: Proposal[], rfps: RFP[], escalations: Escalation[]) {
  const now = Date.now()
  const alerts: { type: 'danger' | 'warning' | 'info'; text: string; link?: string; params?: Record<string, string> }[] = []

  for (const p of proposals) {
    if (p.status === 'in_workflow' && new Date(p.sla.dueDate).getTime() < now) {
      alerts.push({
        type: 'danger',
        text: `تجاوز SLA: ${p.title}`,
        link: '/proposal/$proposalId',
        params: { proposalId: p.id },
      })
    }
    if (p.status === 'in_workflow') {
      const step = p.workflowSteps[p.currentStepIndex]
      if (step?.startedAt) {
        const days = Math.ceil(
          (now - new Date(step.startedAt).getTime()) / (1000 * 60 * 60 * 24),
        )
        if (days > 3) {
          alerts.push({
            type: 'warning',
            text: `مرحلة "${step.name}" واقفة ${days} أيام عند ${step.assignee}`,
            link: '/proposal-workflow/$proposalId',
            params: { proposalId: p.id },
          })
        }
      }
    }
  }

  for (const e of escalations) {
    if (e.status === 'open') {
      alerts.push({
        type: 'danger',
        text: `تصعيد مفتوح: ${e.reason.slice(0, 60)}...`,
        link: '/escalations',
      })
    }
  }

  for (const r of rfps) {
    if (r.status === 'open') {
      const days = Math.ceil(
        (new Date(r.deadline).getTime() - now) / (1000 * 60 * 60 * 24),
      )
      if (days <= 7 && days > 0) {
        alerts.push({
          type: 'info',
          text: `موعد نهائي قريب: ${r.title} (${days} أيام)`,
          link: '/rfp/$rfpId',
          params: { rfpId: r.id },
        })
      }
    }
  }

  return alerts
}

function Dashboard() {
  const { proposals, rfps, escalations } = Route.useLoaderData()
  const stats = computeStats(proposals, rfps, escalations)
  const departments = getDepartmentLoad(proposals)
  const alerts = getAlerts(proposals, rfps, escalations)
  const [showEscalateModal, setShowEscalateModal] = useState(false)
  const [escalateProposalId, setEscalateProposalId] = useState('')
  const [escalateForm, setEscalateForm] = useState({
    toDepartment: '',
    toUser: '',
    reason: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'critical',
  })
  const [submittingEscalation, setSubmittingEscalation] = useState(false)

  const openEscalateModal = (proposalId: string) => {
    const p = proposals.find((x) => x.id === proposalId)
    const currentStep =
      p && p.currentStepIndex >= 0
        ? p.workflowSteps[p.currentStepIndex]
        : null
    setEscalateProposalId(proposalId)
    setEscalateForm({
      toDepartment: currentStep?.department || '',
      toUser: currentStep?.assignee || '',
      reason: '',
      priority: 'medium',
    })
    setShowEscalateModal(true)
  }

  const handleEscalate = async () => {
    if (!escalateForm.reason.trim()) return
    setSubmittingEscalation(true)
    const p = proposals.find((x) => x.id === escalateProposalId)
    const currentStep =
      p && p.currentStepIndex >= 0
        ? p.workflowSteps[p.currentStepIndex]
        : null
    try {
      await createEscalation({
        data: {
          proposalId: escalateProposalId,
          toDepartment: escalateForm.toDepartment,
          toUser: escalateForm.toUser,
          reason: escalateForm.reason,
          priority: escalateForm.priority,
          relatedStepId: currentStep?.id,
        },
      })
      setShowEscalateModal(false)
      window.location.reload()
    } catch (err) {
      console.error(err)
    }
    setSubmittingEscalation(false)
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">لوحة التحكم الإدارية</h1>
          <p className="mt-1 text-sm text-gray-500">
            متابعة شاملة لحالة المنافسات والمقترحات وسير العمل
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <KpiCard
            title="المنافسات المفتوحة"
            value={stats.openRfps.length}
            subtitle={
              stats.nearestDays !== null
                ? `أقرب موعد: ${stats.nearestDays} يوم`
                : undefined
            }
            icon="📋"
            color="blue"
          />
          <KpiCard
            title="المقترحات قيد العمل"
            value={stats.activeProposals.length}
            subtitle={`${stats.inWorkflow.length} في سير العمل`}
            icon="📝"
            color="yellow"
          />
          <KpiCard
            title="متأخرة عن SLA"
            value={stats.overdueSla.length}
            subtitle={
              stats.warningSla.length > 0
                ? `${stats.warningSla.length} قريبة من الموعد`
                : 'لا يوجد تأخير'
            }
            icon="⚠️"
            color={stats.overdueSla.length > 0 ? 'red' : 'green'}
          />
          <KpiCard
            title="معدل الإنجاز"
            value={`${stats.completionRate}%`}
            subtitle={`${stats.approvedProposals.length} معتمد`}
            icon="📊"
            color="green"
          />
          <KpiCard
            title="تصعيدات نشطة"
            value={stats.openEscalations.length}
            icon="🔔"
            color={stats.openEscalations.length > 0 ? 'red' : 'green'}
            link="/escalations"
          />
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Main content: Proposals tracking table + pipeline */}
          <div className="lg:col-span-2 space-y-6">
            {/* Proposals Tracking Table */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">
                  متابعة المنافسات والمقترحات
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        المقترح
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        الحالة
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        المرحلة الحالية
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        مدة المرحلة
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        SLA
                      </th>
                      <th className="px-4 py-3 text-right font-medium text-gray-500">
                        إجراء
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
                      const now = Date.now()
                      const slaDue = new Date(proposal.sla.dueDate).getTime()
                      const daysLeft = Math.ceil(
                        (slaDue - now) / (1000 * 60 * 60 * 24),
                      )
                      const slaPercent = Math.min(
                        100,
                        Math.max(
                          0,
                          ((now - new Date(proposal.sla.startDate).getTime()) /
                            (slaDue -
                              new Date(proposal.sla.startDate).getTime())) *
                            100,
                        ),
                      )

                      let stepDays: number | null = null
                      if (currentStep?.startedAt) {
                        stepDays = Math.max(
                          1,
                          Math.ceil(
                            (now - new Date(currentStep.startedAt).getTime()) /
                              (1000 * 60 * 60 * 24),
                          ),
                        )
                      }

                      return (
                        <tr
                          key={proposal.id}
                          className="hover:bg-gray-50 transition-colors"
                        >
                          <td className="px-4 py-3">
                            <Link
                              to="/proposal/$proposalId"
                              params={{ proposalId: proposal.id }}
                              className="font-medium text-gray-900 hover:text-primary-600"
                            >
                              {proposal.title}
                            </Link>
                            <p className="text-xs text-gray-400 mt-0.5">
                              {proposal.rfpTitle}
                            </p>
                          </td>
                          <td className="px-4 py-3">
                            <ProposalStatusBadge status={proposal.status} />
                          </td>
                          <td className="px-4 py-3">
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
                              <span className="text-sm text-green-600 font-medium">
                                مكتمل
                              </span>
                            ) : proposal.status === 'draft' ? (
                              <span className="text-sm text-gray-400">
                                مسودة
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {stepDays !== null ? (
                              <span
                                className={`text-sm font-medium ${
                                  stepDays > 3
                                    ? 'text-red-600'
                                    : stepDays > 2
                                      ? 'text-yellow-600'
                                      : 'text-gray-600'
                                }`}
                              >
                                {stepDays} يوم
                              </span>
                            ) : (
                              <span className="text-sm text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            {proposal.status === 'in_workflow' ? (
                              <div className="w-28">
                                <div className="flex items-center justify-between text-xs mb-1">
                                  <span
                                    className={
                                      daysLeft <= 0
                                        ? 'text-red-600 font-bold'
                                        : daysLeft <= 3
                                          ? 'text-yellow-600 font-medium'
                                          : 'text-gray-500'
                                    }
                                  >
                                    {daysLeft <= 0
                                      ? 'متأخر!'
                                      : `${daysLeft} يوم`}
                                  </span>
                                </div>
                                <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                                  <div
                                    className={`h-full rounded-full transition-all ${
                                      daysLeft <= 0
                                        ? 'bg-red-500'
                                        : daysLeft <= 3
                                          ? 'bg-yellow-500'
                                          : 'bg-green-500'
                                    }`}
                                    style={{ width: `${slaPercent}%` }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="text-sm text-gray-400">-</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1">
                              <Link
                                to="/proposal/$proposalId"
                                params={{ proposalId: proposal.id }}
                                className="rounded-md px-2 py-1 text-xs font-medium text-primary-600 hover:bg-primary-50 transition-colors"
                              >
                                عرض
                              </Link>
                              {proposal.status === 'in_workflow' && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    openEscalateModal(proposal.id)
                                  }
                                  className="rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 transition-colors"
                                >
                                  تصعيد
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                    {proposals.length === 0 && (
                      <tr>
                        <td colSpan={6} className="px-4 py-8 text-center text-sm text-gray-400">
                          لا توجد مقترحات بعد
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Pipeline View */}
            {proposals.filter((p) => p.workflowSteps.length > 0).length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  مسار سير العمل
                </h2>
                <div className="space-y-4">
                  {proposals
                    .filter((p) => p.workflowSteps.length > 0)
                    .map((proposal) => (
                      <div key={proposal.id}>
                        <div className="flex items-center justify-between mb-2">
                          <Link
                            to="/proposal/$proposalId"
                            params={{ proposalId: proposal.id }}
                            className="text-sm font-medium text-gray-900 hover:text-primary-600"
                          >
                            {proposal.title}
                          </Link>
                          <ProposalStatusBadge status={proposal.status} />
                        </div>
                        <div className="flex items-center gap-1">
                          {proposal.workflowSteps.map((step, i) => (
                            <div key={step.id} className="flex items-center flex-1 min-w-0">
                              <div
                                className={`flex-1 rounded-md px-2 py-1.5 text-center text-[11px] font-medium truncate border ${
                                  step.status === 'approved'
                                    ? 'bg-green-50 text-green-700 border-green-200'
                                    : step.status === 'in_progress'
                                      ? 'bg-blue-50 text-blue-700 border-blue-300 ring-1 ring-blue-200'
                                      : step.status === 'returned'
                                        ? 'bg-orange-50 text-orange-700 border-orange-200'
                                        : 'bg-gray-50 text-gray-400 border-gray-200'
                                }`}
                                title={`${step.name} - ${step.assignee}`}
                              >
                                {step.status === 'approved'
                                  ? '✓'
                                  : step.status === 'returned'
                                    ? '↩'
                                    : step.status === 'in_progress'
                                      ? '●'
                                      : '○'}{' '}
                                {step.name}
                              </div>
                              {i < proposal.workflowSteps.length - 1 && (
                                <span className="mx-0.5 text-gray-300 text-xs shrink-0">
                                  ←
                                </span>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            )}

            {/* Department Load */}
            {departments.length > 0 && (
              <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-gray-900">
                  توزيع الحمل على الإدارات
                </h2>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {departments.map((dept) => (
                    <div
                      key={dept.department}
                      className={`rounded-lg border p-4 ${
                        dept.overdue
                          ? 'border-red-200 bg-red-50'
                          : dept.pending > 0
                            ? 'border-yellow-200 bg-yellow-50'
                            : 'border-gray-200 bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-sm font-bold text-gray-900">
                          {dept.department}
                        </h3>
                        {dept.overdue && (
                          <span className="rounded-full bg-red-100 border border-red-300 px-2 py-0.5 text-[10px] font-bold text-red-700">
                            تأخير
                          </span>
                        )}
                      </div>
                      <div className="flex items-center justify-between text-xs">
                        <div>
                          <span className="text-gray-500">معلقة: </span>
                          <span className="font-bold text-gray-900">
                            {dept.pending}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">مكتملة: </span>
                          <span className="font-bold text-gray-900">
                            {dept.completed}
                          </span>
                        </div>
                        <div>
                          <span className="text-gray-500">م. المعالجة: </span>
                          <span className="font-bold text-gray-900">
                            {dept.avgDays} يوم
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar: Alerts + Recent RFPs */}
          <div className="space-y-6">
            {/* Alerts Panel */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-4 py-3">
                <h2 className="text-base font-bold text-gray-900">
                  التنبيهات والإشعارات
                </h2>
              </div>
              <div className="max-h-[400px] overflow-y-auto">
                {alerts.length === 0 ? (
                  <div className="p-6 text-center">
                    <span className="text-3xl">✅</span>
                    <p className="mt-2 text-sm text-gray-500">
                      لا توجد تنبيهات حالياً
                    </p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {alerts.map((alert, i) => (
                      <div key={i} className="px-4 py-3">
                        <div className="flex items-start gap-2">
                          <span
                            className={`mt-0.5 flex h-2 w-2 shrink-0 rounded-full ${
                              alert.type === 'danger'
                                ? 'bg-red-500'
                                : alert.type === 'warning'
                                  ? 'bg-yellow-500'
                                  : 'bg-blue-500'
                            }`}
                          />
                          {alert.link && !alert.params ? (
                            <Link
                              to={alert.link as any}
                              className="text-sm text-gray-700 hover:text-primary-600 leading-relaxed"
                            >
                              {alert.text}
                            </Link>
                          ) : alert.link && alert.params ? (
                            <Link
                              to={alert.link as any}
                              params={alert.params}
                              className="text-sm text-gray-700 hover:text-primary-600 leading-relaxed"
                            >
                              {alert.text}
                            </Link>
                          ) : (
                            <p className="text-sm text-gray-700 leading-relaxed">
                              {alert.text}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Upcoming RFP Deadlines */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                <h2 className="text-base font-bold text-gray-900">
                  مواعيد المنافسات القادمة
                </h2>
                <Link
                  to="/rfps"
                  className="text-xs text-primary-600 hover:text-primary-700 font-medium"
                >
                  عرض الكل
                </Link>
              </div>
              <div className="divide-y divide-gray-100">
                {stats.openRfps
                  .sort(
                    (a, b) =>
                      new Date(a.deadline).getTime() -
                      new Date(b.deadline).getTime(),
                  )
                  .slice(0, 5)
                  .map((rfp) => {
                    const days = Math.max(
                      0,
                      Math.ceil(
                        (new Date(rfp.deadline).getTime() - Date.now()) /
                          (1000 * 60 * 60 * 24),
                      ),
                    )
                    return (
                      <Link
                        key={rfp.id}
                        to="/rfp/$rfpId"
                        params={{ rfpId: rfp.id }}
                        className="block px-4 py-3 hover:bg-gray-50 transition-colors"
                      >
                        <p className="text-sm font-medium text-gray-900 truncate">
                          {rfp.title}
                        </p>
                        <div className="mt-1 flex items-center justify-between">
                          <span className="text-xs text-gray-400">
                            {rfp.entity}
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              days <= 7
                                ? 'text-red-600'
                                : days <= 14
                                  ? 'text-yellow-600'
                                  : 'text-gray-500'
                            }`}
                          >
                            {days} يوم
                          </span>
                        </div>
                      </Link>
                    )
                  })}
              </div>
            </div>

            {/* Active Escalations Summary */}
            {stats.openEscalations.length > 0 && (
              <div className="rounded-xl border border-red-200 bg-red-50 shadow-sm">
                <div className="flex items-center justify-between border-b border-red-200 px-4 py-3">
                  <h2 className="text-base font-bold text-red-900">
                    تصعيدات نشطة
                  </h2>
                  <Link
                    to="/escalations"
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    عرض الكل
                  </Link>
                </div>
                <div className="divide-y divide-red-100">
                  {stats.openEscalations.slice(0, 3).map((esc) => (
                    <div key={esc.id} className="px-4 py-3">
                      <div className="flex items-center gap-2 mb-1">
                        <EscalationPriorityBadge priority={esc.priority} />
                        <span className="text-xs text-red-600">
                          → {esc.toDepartment}
                        </span>
                      </div>
                      <p className="text-sm text-red-900 truncate">
                        {esc.reason}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Escalation Modal */}
      {showEscalateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              إنشاء تصعيد
            </h3>
            <div className="space-y-4">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  القسم المصعّد إليه
                </label>
                <input
                  value={escalateForm.toDepartment}
                  onChange={(e) =>
                    setEscalateForm({
                      ...escalateForm,
                      toDepartment: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  الشخص المسؤول
                </label>
                <input
                  value={escalateForm.toUser}
                  onChange={(e) =>
                    setEscalateForm({
                      ...escalateForm,
                      toUser: e.target.value,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  الأولوية
                </label>
                <select
                  value={escalateForm.priority}
                  onChange={(e) =>
                    setEscalateForm({
                      ...escalateForm,
                      priority: e.target.value as any,
                    })
                  }
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                >
                  <option value="low">منخفضة</option>
                  <option value="medium">متوسطة</option>
                  <option value="high">عالية</option>
                  <option value="critical">حرجة</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">
                  سبب التصعيد *
                </label>
                <textarea
                  value={escalateForm.reason}
                  onChange={(e) =>
                    setEscalateForm({
                      ...escalateForm,
                      reason: e.target.value,
                    })
                  }
                  rows={3}
                  placeholder="اذكر سبب التصعيد بالتفصيل..."
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none focus:ring-1 focus:ring-primary-500"
                />
              </div>
            </div>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setShowEscalateModal(false)}
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
              >
                إلغاء
              </button>
              <button
                type="button"
                onClick={handleEscalate}
                disabled={submittingEscalation || !escalateForm.reason.trim()}
                className="flex-1 rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                {submittingEscalation ? 'جاري الإرسال...' : 'إرسال التصعيد'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppLayout>
  )
}

function KpiCard({
  title,
  value,
  subtitle,
  icon,
  color,
  link,
}: {
  title: string
  value: number | string
  subtitle?: string
  icon: string
  color: 'blue' | 'yellow' | 'green' | 'red' | 'purple'
  link?: string
}) {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200',
    yellow: 'bg-yellow-50 border-yellow-200',
    green: 'bg-green-50 border-green-200',
    red: 'bg-red-50 border-red-200',
    purple: 'bg-purple-50 border-purple-200',
  }

  const content = (
    <div
      className={`rounded-xl border p-4 ${colorClasses[color]} transition-shadow hover:shadow-sm`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <span className="text-2xl font-bold text-gray-900">{value}</span>
      </div>
      <p className="text-xs font-medium text-gray-600">{title}</p>
      {subtitle && (
        <p className="mt-0.5 text-[11px] text-gray-400">{subtitle}</p>
      )}
    </div>
  )

  if (link) {
    return <Link to={link as any}>{content}</Link>
  }
  return content
}

function EscalationPriorityBadge({
  priority,
}: {
  priority: 'low' | 'medium' | 'high' | 'critical'
}) {
  const config = {
    low: { label: 'منخفضة', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    medium: {
      label: 'متوسطة',
      classes: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    },
    high: { label: 'عالية', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
    critical: { label: 'حرجة', classes: 'bg-red-100 text-red-700 border-red-200' },
  }
  const { label, classes } = config[priority]
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${classes}`}
    >
      {label}
    </span>
  )
}
