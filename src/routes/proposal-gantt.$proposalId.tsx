import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import {
  ProposalStatusBadge,
  WorkflowStepStatusBadge,
} from '~/components/StatusBadge'
import { fetchProposalById } from '~/server/proposals'
import type { Proposal, WorkflowStep } from '~/lib/types'

export const Route = createFileRoute('/proposal-gantt/$proposalId')({
  loader: ({ params }) =>
    fetchProposalById({ data: { id: params.proposalId } }),
  component: ProposalGanttChart,
})

const STATUS_COLORS = {
  approved: {
    bar: 'bg-emerald-500',
    barLight: 'bg-emerald-100',
    text: 'text-emerald-700',
    border: 'border-emerald-200',
  },
  in_progress: {
    bar: 'bg-blue-500',
    barLight: 'bg-blue-100',
    text: 'text-blue-700',
    border: 'border-blue-200',
  },
  pending: {
    bar: 'bg-gray-300',
    barLight: 'bg-gray-50',
    text: 'text-gray-500',
    border: 'border-gray-200',
  },
  returned: {
    bar: 'bg-amber-500',
    barLight: 'bg-amber-100',
    text: 'text-amber-700',
    border: 'border-amber-200',
  },
  skipped: {
    bar: 'bg-gray-200',
    barLight: 'bg-gray-50',
    text: 'text-gray-400',
    border: 'border-gray-100',
  },
} as const

function computeTimeline(proposal: Proposal) {
  const slaStart = new Date(proposal.sla.startDate)
  const slaDue = new Date(proposal.sla.dueDate)
  const now = new Date()
  const totalMs = slaDue.getTime() - slaStart.getTime()

  const dayMs = 24 * 60 * 60 * 1000
  const totalDays = Math.ceil(totalMs / dayMs)

  const days: Date[] = []
  for (let i = 0; i <= totalDays; i++) {
    days.push(new Date(slaStart.getTime() + i * dayMs))
  }

  const todayPercent = Math.min(
    100,
    Math.max(0, ((now.getTime() - slaStart.getTime()) / totalMs) * 100),
  )

  return { slaStart, slaDue, now, totalMs, days, todayPercent, totalDays }
}

interface StepBar {
  step: WorkflowStep
  index: number
  startPercent: number
  widthPercent: number
  actualDays: number | null
}

function computeStepBars(proposal: Proposal, slaStart: Date, totalMs: number): StepBar[] {
  const steps = proposal.workflowSteps
  if (steps.length === 0) return []

  const avgStepMs = totalMs / steps.length
  const now = new Date()

  return steps.map((step, i) => {
    let startMs: number
    let endMs: number
    let actualDays: number | null = null

    if (step.startedAt) {
      startMs = new Date(step.startedAt).getTime() - slaStart.getTime()

      if (step.completedAt) {
        endMs = new Date(step.completedAt).getTime() - slaStart.getTime()
        actualDays = Math.max(
          1,
          Math.ceil((endMs - startMs) / (24 * 60 * 60 * 1000)),
        )
      } else {
        endMs = now.getTime() - slaStart.getTime()
        actualDays = Math.max(
          1,
          Math.ceil((endMs - startMs) / (24 * 60 * 60 * 1000)),
        )
      }
    } else {
      const lastKnown = steps
        .slice(0, i)
        .reverse()
        .find((s) => s.completedAt || s.startedAt)
      const baseMs = lastKnown
        ? (lastKnown.completedAt
            ? new Date(lastKnown.completedAt).getTime()
            : new Date(lastKnown.startedAt!).getTime() + avgStepMs) -
          slaStart.getTime()
        : i * avgStepMs
      startMs = baseMs
      endMs = startMs + avgStepMs
    }

    const startPercent = Math.max(0, Math.min(100, (startMs / totalMs) * 100))
    const widthPercent = Math.max(
      2,
      Math.min(100 - startPercent, ((endMs - startMs) / totalMs) * 100),
    )

    return { step, index: i, startPercent, widthPercent, actualDays }
  })
}

function formatDate(date: Date) {
  return date.toLocaleDateString('ar-SA', {
    month: 'short',
    day: 'numeric',
  })
}

function formatFullDate(date: Date) {
  return date.toLocaleDateString('ar-SA', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'long',
  })
}

function ProposalGanttChart() {
  const proposal = Route.useLoaderData()
  const { slaStart, slaDue, now, totalMs, days, todayPercent, totalDays } =
    computeTimeline(proposal)

  const stepBars = computeStepBars(proposal, slaStart, totalMs)

  const daysElapsed = Math.ceil(
    (now.getTime() - slaStart.getTime()) / (24 * 60 * 60 * 1000),
  )
  const daysLeft = Math.max(
    0,
    Math.ceil((slaDue.getTime() - now.getTime()) / (24 * 60 * 60 * 1000)),
  )
  const completedSteps = proposal.workflowSteps.filter(
    (s) => s.status === 'approved',
  ).length
  const progress =
    proposal.workflowSteps.length > 0
      ? Math.round((completedSteps / proposal.workflowSteps.length) * 100)
      : 0

  const hasWorkflow = proposal.workflowSteps.length > 0

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-gray-500">
          <Link
            to="/proposals"
            className="hover:text-primary-600 transition-colors"
          >
            المقترحات
          </Link>
          <span>/</span>
          <Link
            to="/proposal/$proposalId"
            params={{ proposalId: proposal.id }}
            className="hover:text-primary-600 transition-colors"
          >
            {proposal.title}
          </Link>
          <span>/</span>
          <span className="text-gray-900">مخطط جانت</span>
        </div>

        {/* Header */}
        <div className="flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">
              مخطط جانت - الجدول الزمني التنفيذي
            </h1>
            <p className="mt-1 text-sm text-gray-500">{proposal.title}</p>
          </div>
          <div className="flex items-center gap-3">
            <ProposalStatusBadge status={proposal.status} />
            <Link
              to="/proposal/$proposalId"
              params={{ proposalId: proposal.id }}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
            >
              العودة للمقترح
            </Link>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid gap-4 sm:grid-cols-5">
          <SummaryCard
            label="إجمالي أيام SLA"
            value={`${proposal.sla.totalDays} يوم`}
            color="bg-primary-50 text-primary-700"
          />
          <SummaryCard
            label="الأيام المنقضية"
            value={`${daysElapsed} يوم`}
            color="bg-blue-50 text-blue-700"
          />
          <SummaryCard
            label="الأيام المتبقية"
            value={`${daysLeft} يوم`}
            color={daysLeft <= 2 ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}
          />
          <SummaryCard
            label="المراحل المكتملة"
            value={`${completedSteps} / ${proposal.workflowSteps.length}`}
            color="bg-amber-50 text-amber-700"
          />
          <SummaryCard
            label="نسبة الإنجاز"
            value={`${progress}%`}
            color="bg-purple-50 text-purple-700"
          />
        </div>

        {!hasWorkflow ? (
          <div className="rounded-xl border border-gray-200 bg-white p-12 text-center shadow-sm">
            <div className="text-5xl mb-4">📋</div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              لم يبدأ سير العمل بعد
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              يجب بدء سير العمل أولاً لعرض مخطط جانت الزمني
            </p>
            {proposal.status === 'draft' && (
              <Link
                to="/proposal-draft/$proposalId"
                params={{ proposalId: proposal.id }}
                className="inline-block rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-primary-700 transition-colors"
              >
                تعديل المسودة وبدء سير العمل
              </Link>
            )}
          </div>
        ) : (
          <>
            {/* Gantt Chart */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">
                  مخطط جانت - مراحل سير العمل
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  من {formatFullDate(slaStart)} إلى {formatFullDate(slaDue)}
                </p>
              </div>

              <div className="p-6">
                {/* Legend */}
                <div className="mb-6 flex flex-wrap items-center gap-4">
                  <LegendItem color="bg-emerald-500" label="مكتملة" />
                  <LegendItem color="bg-blue-500" label="قيد التنفيذ" />
                  <LegendItem color="bg-gray-300" label="في الانتظار" />
                  <LegendItem color="bg-amber-500" label="مُرجعة" />
                  <div className="flex items-center gap-1.5">
                    <div className="h-4 w-0.5 bg-red-500" />
                    <span className="text-xs text-gray-600">اليوم</span>
                  </div>
                </div>

                {/* Timeline Header */}
                <div className="flex">
                  {/* Step labels column */}
                  <div className="w-56 shrink-0" />

                  {/* Timeline scale */}
                  <div className="relative flex-1 border-b border-gray-200 pb-2">
                    <div className="flex justify-between">
                      {days
                        .filter((_, i) => {
                          if (totalDays <= 14) return true
                          if (totalDays <= 30) return i % 2 === 0
                          return i % 3 === 0
                        })
                        .map((day, i) => (
                          <span
                            key={i}
                            className="text-[10px] text-gray-400 font-medium"
                          >
                            {formatDate(day)}
                          </span>
                        ))}
                    </div>
                  </div>
                </div>

                {/* Step Rows */}
                <div className="mt-1">
                  {stepBars.map((bar) => {
                    const colors =
                      STATUS_COLORS[bar.step.status] || STATUS_COLORS.pending
                    return (
                      <div key={bar.step.id} className="group flex items-center">
                        {/* Step label */}
                        <div className="w-56 shrink-0 py-3 pl-4">
                          <div className="flex items-center gap-2">
                            <div
                              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold ${
                                bar.step.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : bar.step.status === 'in_progress'
                                    ? 'bg-blue-100 text-blue-700'
                                    : bar.step.status === 'returned'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-gray-100 text-gray-500'
                              }`}
                            >
                              {bar.step.status === 'approved'
                                ? '✓'
                                : bar.step.status === 'returned'
                                  ? '↩'
                                  : bar.index + 1}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {bar.step.name}
                              </p>
                              <p className="text-[10px] text-gray-400 truncate">
                                {bar.step.department}
                              </p>
                            </div>
                          </div>
                        </div>

                        {/* Bar area */}
                        <div className="relative flex-1 py-3">
                          {/* Grid lines */}
                          <div className="absolute inset-0 flex">
                            {days.map((_, i) => (
                              <div
                                key={i}
                                className="flex-1 border-l border-gray-100 first:border-l-0"
                              />
                            ))}
                          </div>

                          {/* Today marker */}
                          {todayPercent > 0 && todayPercent < 100 && (
                            <div
                              className="absolute top-0 bottom-0 w-px bg-red-400 z-10"
                              style={{ right: `${todayPercent}%` }}
                            />
                          )}

                          {/* Bar */}
                          <div className="relative h-9 w-full">
                            <div
                              className={`absolute top-0.5 h-8 rounded-md ${colors.bar} shadow-sm transition-all group-hover:shadow-md flex items-center overflow-hidden`}
                              style={{
                                right: `${bar.startPercent}%`,
                                width: `${bar.widthPercent}%`,
                              }}
                            >
                              <span className="px-2 text-[10px] font-medium text-white truncate">
                                {bar.step.assignee}
                                {bar.actualDays !== null &&
                                  ` (${bar.actualDays} ${bar.actualDays === 1 ? 'يوم' : 'أيام'})`}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>

                {/* Today indicator at bottom */}
                {todayPercent > 0 && todayPercent < 100 && (
                  <div className="flex mt-2">
                    <div className="w-56 shrink-0" />
                    <div className="relative flex-1">
                      <div
                        className="absolute flex flex-col items-center"
                        style={{ right: `${todayPercent}%`, transform: 'translateX(50%)' }}
                      >
                        <div className="h-2 w-px bg-red-400" />
                        <span className="text-[10px] font-medium text-red-500 mt-0.5">
                          اليوم
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Step Details Table */}
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">
                  تفاصيل المراحل
                </h2>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 bg-gray-50">
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        #
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        المرحلة
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        القسم
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        المسؤول
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        تاريخ البدء
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        تاريخ الانتهاء
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        المدة
                      </th>
                      <th className="px-6 py-3 text-right font-medium text-gray-500">
                        الحالة
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {proposal.workflowSteps.map((step, i) => {
                      let duration = '—'
                      if (step.startedAt && step.completedAt) {
                        const d = Math.ceil(
                          (new Date(step.completedAt).getTime() -
                            new Date(step.startedAt).getTime()) /
                            (24 * 60 * 60 * 1000),
                        )
                        duration = `${Math.max(1, d)} ${d === 1 ? 'يوم' : 'أيام'}`
                      } else if (step.startedAt) {
                        const d = Math.ceil(
                          (Date.now() - new Date(step.startedAt).getTime()) /
                            (24 * 60 * 60 * 1000),
                        )
                        duration = `${Math.max(1, d)} ${d === 1 ? 'يوم' : 'أيام'} (مستمر)`
                      }

                      return (
                        <tr
                          key={step.id}
                          className={`border-b border-gray-100 ${
                            step.status === 'in_progress' ? 'bg-blue-50/50' : ''
                          }`}
                        >
                          <td className="px-6 py-3 text-gray-500 font-medium">
                            {i + 1}
                          </td>
                          <td className="px-6 py-3 font-medium text-gray-900">
                            {step.name}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {step.department}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {step.assignee}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {step.startedAt
                              ? new Date(step.startedAt).toLocaleDateString(
                                  'ar-SA',
                                  { month: 'short', day: 'numeric', year: 'numeric' },
                                )
                              : '—'}
                          </td>
                          <td className="px-6 py-3 text-gray-600">
                            {step.completedAt
                              ? new Date(step.completedAt).toLocaleDateString(
                                  'ar-SA',
                                  { month: 'short', day: 'numeric', year: 'numeric' },
                                )
                              : '—'}
                          </td>
                          <td className="px-6 py-3 text-gray-600">{duration}</td>
                          <td className="px-6 py-3">
                            <WorkflowStepStatusBadge status={step.status} />
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* SLA Timeline Bar */}
            <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-gray-900">
                مؤشر SLA الزمني
              </h2>
              <div className="relative">
                <div className="h-4 w-full overflow-hidden rounded-full bg-gray-200">
                  <div
                    className={`h-full rounded-full transition-all ${
                      daysLeft <= 2
                        ? 'bg-red-500'
                        : daysLeft <= 5
                          ? 'bg-amber-500'
                          : 'bg-emerald-500'
                    }`}
                    style={{
                      width: `${Math.min(100, (daysElapsed / proposal.sla.totalDays) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-2 flex justify-between text-xs text-gray-500">
                  <span>{formatFullDate(slaStart)}</span>
                  <span
                    className={
                      daysLeft <= 2
                        ? 'font-bold text-red-600'
                        : 'font-medium text-gray-700'
                    }
                  >
                    الموعد النهائي: {formatFullDate(slaDue)}
                  </span>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AppLayout>
  )
}

function SummaryCard({
  label,
  value,
  color,
}: {
  label: string
  value: string
  color: string
}) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="text-xs font-medium text-gray-500 mb-1">{label}</p>
      <p className={`text-xl font-bold rounded-lg inline-block px-2 py-0.5 ${color}`}>
        {value}
      </p>
    </div>
  )
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5">
      <div className={`h-3 w-6 rounded-sm ${color}`} />
      <span className="text-xs text-gray-600">{label}</span>
    </div>
  )
}
