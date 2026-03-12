import { createFileRoute } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { fetchProposals } from '~/server/proposals'
import { fetchRfps } from '~/server/rfps'
import type { Proposal, RFP } from '~/lib/types'

export const Route = createFileRoute('/executive-kpis')({
  loader: async () => {
    const [proposals, rfps] = await Promise.all([
      fetchProposals(),
      fetchRfps(),
    ])
    return { proposals, rfps }
  },
  component: ExecutiveKPIs,
})

function getMonthKey(dateStr: string) {
  const d = new Date(dateStr)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

const MONTH_NAMES: Record<string, string> = {
  '01': 'يناير',
  '02': 'فبراير',
  '03': 'مارس',
  '04': 'أبريل',
  '05': 'مايو',
  '06': 'يونيو',
  '07': 'يوليو',
  '08': 'أغسطس',
  '09': 'سبتمبر',
  '10': 'أكتوبر',
  '11': 'نوفمبر',
  '12': 'ديسمبر',
}

function formatMonthLabel(key: string) {
  const [, m] = key.split('-')
  return MONTH_NAMES[m] || key
}

function formatCurrency(amount: number) {
  if (amount >= 1_000_000) {
    return `${(amount / 1_000_000).toFixed(1)} م.ر`
  }
  return `${(amount / 1_000).toFixed(0)} ألف ر`
}

function computeWinRate(proposals: Proposal[]) {
  const decided = proposals.filter(
    (p) => p.outcome === 'won' || p.outcome === 'lost',
  )
  const won = decided.filter((p) => p.outcome === 'won')
  const rate = decided.length > 0 ? Math.round((won.length / decided.length) * 100) : 0

  const now = new Date()
  const currentMonth = getMonthKey(now.toISOString())
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
  const prevMonth = getMonthKey(prevDate.toISOString())

  const currentDecided = decided.filter((p) => getMonthKey(p.createdAt) === currentMonth)
  const currentWon = currentDecided.filter((p) => p.outcome === 'won')
  const currentRate = currentDecided.length > 0 ? Math.round((currentWon.length / currentDecided.length) * 100) : null

  const prevDecided = decided.filter((p) => getMonthKey(p.createdAt) === prevMonth)
  const prevWon = prevDecided.filter((p) => p.outcome === 'won')
  const prevRate = prevDecided.length > 0 ? Math.round((prevWon.length / prevDecided.length) * 100) : null

  const trend = currentRate !== null && prevRate !== null ? currentRate - prevRate : null

  return { rate, wonCount: won.length, lostCount: decided.length - won.length, trend }
}

function computeCycleTime(proposals: Proposal[]) {
  const completed = proposals.filter((p) => {
    if (p.submittedAt) return true
    return p.status === 'approved' && p.workflowSteps.some((s) => s.completedAt)
  })

  if (completed.length === 0) return { avgDays: 0, targetDays: 14, proposals: [] }

  const items = completed.map((p) => {
    const end = p.submittedAt || p.workflowSteps.filter((s) => s.completedAt).sort((a, b) =>
      new Date(b.completedAt!).getTime() - new Date(a.completedAt!).getTime()
    )[0]?.completedAt || p.updatedAt
    const days = Math.max(1, Math.ceil(
      (new Date(end).getTime() - new Date(p.createdAt).getTime()) / (1000 * 60 * 60 * 24),
    ))
    return { title: p.title, days, sla: p.sla.totalDays }
  })

  const avgDays = Math.round(items.reduce((s, i) => s + i.days, 0) / items.length)
  const avgTarget = Math.round(items.reduce((s, i) => s + i.sla, 0) / items.length)

  return { avgDays, targetDays: avgTarget, proposals: items }
}

interface StepAvg {
  name: string
  avgDays: number
  count: number
}

function computeStepTimes(proposals: Proposal[]): StepAvg[] {
  const stepMap = new Map<string, { totalDays: number; count: number }>()

  for (const p of proposals) {
    for (const step of p.workflowSteps) {
      if (step.status === 'approved' && step.startedAt && step.completedAt) {
        const days = Math.max(0.5, (
          new Date(step.completedAt).getTime() - new Date(step.startedAt).getTime()
        ) / (1000 * 60 * 60 * 24))
        const entry = stepMap.get(step.name) || { totalDays: 0, count: 0 }
        entry.totalDays += days
        entry.count++
        stepMap.set(step.name, entry)
      }
    }
  }

  return Array.from(stepMap.entries())
    .map(([name, data]) => ({
      name,
      avgDays: Math.round((data.totalDays / data.count) * 10) / 10,
      count: data.count,
    }))
    .sort((a, b) => b.avgDays - a.avgDays)
}

function computeSlaCompliance(proposals: Proposal[]) {
  const withSla = proposals.filter(
    (p) => p.status === 'approved' || p.status === 'rejected' || p.status === 'in_workflow',
  )

  if (withSla.length === 0) return { rate: 100, monthly: [] }

  const compliant = withSla.filter((p) => {
    if (p.status === 'in_workflow') {
      return new Date(p.sla.dueDate).getTime() >= Date.now()
    }
    const lastStep = [...p.workflowSteps].reverse().find((s) => s.completedAt)
    if (lastStep?.completedAt) {
      return new Date(lastStep.completedAt).getTime() <= new Date(p.sla.dueDate).getTime()
    }
    return new Date(p.updatedAt).getTime() <= new Date(p.sla.dueDate).getTime()
  })

  const rate = Math.round((compliant.length / withSla.length) * 100)

  const monthMap = new Map<string, { total: number; compliant: number }>()
  for (const p of withSla) {
    const key = getMonthKey(p.createdAt)
    const entry = monthMap.get(key) || { total: 0, compliant: 0 }
    entry.total++
    if (compliant.includes(p)) entry.compliant++
    monthMap.set(key, entry)
  }

  const monthly = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      rate: Math.round((data.compliant / data.total) * 100),
    }))

  return { rate, monthly }
}

interface RiskRfp {
  rfp: RFP
  daysLeft: number
  riskLevel: 'danger' | 'warning' | 'safe'
  hasProposal: boolean
}

function computeRiskDeadlines(rfps: RFP[], proposals: Proposal[]): RiskRfp[] {
  const now = Date.now()
  return rfps
    .filter((r) => r.status === 'open')
    .map((rfp) => {
      const daysLeft = Math.ceil(
        (new Date(rfp.deadline).getTime() - now) / (1000 * 60 * 60 * 24),
      )
      const riskLevel: 'danger' | 'warning' | 'safe' =
        daysLeft < 7 ? 'danger' : daysLeft < 14 ? 'warning' : 'safe'
      const hasProposal = proposals.some((p) => p.rfpId === rfp.id)
      return { rfp, daysLeft, riskLevel, hasProposal }
    })
    .sort((a, b) => a.daysLeft - b.daysLeft)
}

interface DeptPerf {
  department: string
  avgDays: number
  totalReviews: number
  totalReturns: number
  returnRate: number
}

function computeDeptComparison(proposals: Proposal[]): DeptPerf[] {
  const deptMap = new Map<string, { totalDays: number; completed: number; returned: number }>()

  for (const p of proposals) {
    for (const step of p.workflowSteps) {
      const dept = step.department
      const entry = deptMap.get(dept) || { totalDays: 0, completed: 0, returned: 0 }

      if (step.status === 'approved' && step.startedAt && step.completedAt) {
        entry.completed++
        entry.totalDays += Math.max(1, Math.ceil(
          (new Date(step.completedAt).getTime() - new Date(step.startedAt).getTime()) / (1000 * 60 * 60 * 24),
        ))
      }
      if (step.status === 'returned') {
        entry.returned++
      }
      deptMap.set(dept, entry)
    }
  }

  return Array.from(deptMap.entries())
    .map(([department, data]) => ({
      department,
      avgDays: data.completed > 0 ? Math.round((data.totalDays / data.completed) * 10) / 10 : 0,
      totalReviews: data.completed + data.returned,
      totalReturns: data.returned,
      returnRate: (data.completed + data.returned) > 0
        ? Math.round((data.returned / (data.completed + data.returned)) * 100)
        : 0,
    }))
    .sort((a, b) => a.avgDays - b.avgDays)
}

interface MonthlyData {
  month: string
  label: string
  submitted: number
  approved: number
}

function computeMonthlyTrend(proposals: Proposal[]): MonthlyData[] {
  const monthMap = new Map<string, { submitted: number; approved: number }>()

  for (const p of proposals) {
    const key = getMonthKey(p.createdAt)
    const entry = monthMap.get(key) || { submitted: 0, approved: 0 }
    entry.submitted++
    if (p.status === 'approved') entry.approved++
    monthMap.set(key, entry)
  }

  return Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-6)
    .map(([month, data]) => ({
      month,
      label: formatMonthLabel(month),
      ...data,
    }))
}

function ExecutiveKPIs() {
  const { proposals, rfps } = Route.useLoaderData()

  const winRate = computeWinRate(proposals)
  const cycleTime = computeCycleTime(proposals)
  const stepTimes = computeStepTimes(proposals)
  const slaCompliance = computeSlaCompliance(proposals)
  const riskDeadlines = computeRiskDeadlines(rfps, proposals)
  const deptComparison = computeDeptComparison(proposals)
  const monthlyTrend = computeMonthlyTrend(proposals)

  const maxStepDays = Math.max(...stepTimes.map((s) => s.avgDays), 1)
  const maxMonthly = Math.max(
    ...monthlyTrend.map((m) => Math.max(m.submitted, m.approved)),
    1,
  )

  return (
    <AppLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">المؤشرات التنفيذية</h1>
          <p className="mt-1 text-sm text-gray-500">
            نظرة شاملة على أداء إدارة المقترحات والمنافسات
          </p>
        </div>

        {/* Row 1: Win Rate + Cycle Time + SLA */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Win Rate */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">معدل الفوز</h2>
            <div className="flex items-center gap-6">
              <div className="relative flex h-28 w-28 shrink-0 items-center justify-center">
                <svg className="h-28 w-28 -rotate-90" viewBox="0 0 100 100">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="#e5e7eb" strokeWidth="8" />
                  <circle
                    cx="50" cy="50" r="42" fill="none"
                    stroke={winRate.rate >= 60 ? '#10b981' : winRate.rate >= 40 ? '#f59e0b' : '#ef4444'}
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${(winRate.rate / 100) * 264} 264`}
                  />
                </svg>
                <span className="absolute text-2xl font-bold text-gray-900">
                  {winRate.rate}%
                </span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <span className="inline-block h-3 w-3 rounded-full bg-emerald-500" />
                  <span className="text-gray-600">فوز: {winRate.wonCount}</span>
                </div>
                <div className="flex items-center gap-2 text-sm">
                  <span className="inline-block h-3 w-3 rounded-full bg-red-500" />
                  <span className="text-gray-600">خسارة: {winRate.lostCount}</span>
                </div>
                {winRate.trend !== null && (
                  <div className={`text-xs font-medium ${winRate.trend >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                    {winRate.trend >= 0 ? '▲' : '▼'} {Math.abs(winRate.trend)}% عن الشهر السابق
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Cycle Time */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">متوسط وقت الدورة</h2>
            <div className="mb-4 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">{cycleTime.avgDays}</span>
              <span className="text-sm text-gray-500">يوم</span>
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>المتوسط الفعلي</span>
                <span>الهدف ({cycleTime.targetDays} يوم)</span>
              </div>
              <div className="relative h-4 w-full overflow-hidden rounded-full bg-gray-100">
                <div
                  className={`absolute inset-y-0 right-0 rounded-full transition-all ${
                    cycleTime.avgDays <= cycleTime.targetDays ? 'bg-emerald-500' : 'bg-amber-500'
                  }`}
                  style={{
                    width: `${Math.min(100, (cycleTime.avgDays / Math.max(cycleTime.targetDays * 1.5, cycleTime.avgDays)) * 100)}%`,
                  }}
                />
                <div
                  className="absolute inset-y-0 w-0.5 bg-gray-800"
                  style={{
                    right: `${(cycleTime.targetDays / Math.max(cycleTime.targetDays * 1.5, cycleTime.avgDays)) * 100}%`,
                  }}
                />
              </div>
              <p className={`text-xs font-medium ${cycleTime.avgDays <= cycleTime.targetDays ? 'text-emerald-600' : 'text-amber-600'}`}>
                {cycleTime.avgDays <= cycleTime.targetDays
                  ? 'ضمن الهدف المحدد'
                  : `يتجاوز الهدف بـ ${cycleTime.avgDays - cycleTime.targetDays} يوم`}
              </p>
            </div>
          </div>

          {/* SLA Compliance */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">الالتزام بالـ SLA</h2>
            <div className="mb-2 flex items-baseline gap-2">
              <span className="text-4xl font-bold text-gray-900">{slaCompliance.rate}%</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  slaCompliance.rate >= 90
                    ? 'bg-emerald-100 text-emerald-700'
                    : slaCompliance.rate >= 70
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-red-100 text-red-700'
                }`}
              >
                {slaCompliance.rate >= 90 ? 'ممتاز' : slaCompliance.rate >= 70 ? 'جيد' : 'يحتاج تحسين'}
              </span>
            </div>
            {slaCompliance.monthly.length > 1 && (
              <div className="mt-4">
                <div className="flex items-end gap-1" style={{ height: 60 }}>
                  {slaCompliance.monthly.map((m) => (
                    <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                      <div
                        className={`w-full rounded-t ${
                          m.rate >= 90 ? 'bg-emerald-400' : m.rate >= 70 ? 'bg-amber-400' : 'bg-red-400'
                        }`}
                        style={{ height: `${(m.rate / 100) * 50}px` }}
                      />
                      <span className="text-[10px] text-gray-500">{m.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Step Times + Department Comparison */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Step Time Analysis */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">تحليل وقت المراحل</h2>
            {stepTimes.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">لا توجد بيانات كافية</p>
            ) : (
              <div className="space-y-3">
                {stepTimes.map((step, idx) => {
                  const isMax = idx === 0 && stepTimes.length > 1
                  return (
                    <div key={step.name} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className={`font-medium ${isMax ? 'text-red-700' : 'text-gray-700'}`}>
                          {step.name}
                          {isMax && <span className="mr-2 text-xs text-red-500">(الأبطأ)</span>}
                        </span>
                        <span className={`text-xs ${isMax ? 'font-bold text-red-600' : 'text-gray-500'}`}>
                          {step.avgDays} يوم ({step.count} مراجعة)
                        </span>
                      </div>
                      <div className="relative h-3 w-full overflow-hidden rounded-full bg-gray-100">
                        <div
                          className={`absolute inset-y-0 right-0 rounded-full transition-all ${
                            isMax ? 'bg-red-500' : 'bg-primary-500'
                          }`}
                          style={{ width: `${(step.avgDays / maxStepDays) * 100}%` }}
                        />
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Department Comparison */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">أداء الأقسام المقارن</h2>
            {deptComparison.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">لا توجد بيانات كافية</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-200 text-gray-500">
                      <th className="pb-2 pr-0 text-right font-medium">القسم</th>
                      <th className="pb-2 text-center font-medium">متوسط الأيام</th>
                      <th className="pb-2 text-center font-medium">المراجعات</th>
                      <th className="pb-2 text-center font-medium">الإرجاعات</th>
                      <th className="pb-2 pl-0 text-center font-medium">نسبة الإرجاع</th>
                    </tr>
                  </thead>
                  <tbody>
                    {deptComparison.map((dept) => {
                      const isSlowest =
                        dept.avgDays === Math.max(...deptComparison.map((d) => d.avgDays)) &&
                        deptComparison.length > 1
                      const highestReturn =
                        dept.returnRate === Math.max(...deptComparison.map((d) => d.returnRate)) &&
                        dept.returnRate > 0
                      return (
                        <tr key={dept.department} className="border-b border-gray-100">
                          <td className="py-2.5 pr-0 text-right font-medium text-gray-700">
                            {dept.department}
                          </td>
                          <td className="py-2.5 text-center">
                            <span className={isSlowest ? 'font-bold text-red-600' : 'text-gray-600'}>
                              {dept.avgDays}
                            </span>
                          </td>
                          <td className="py-2.5 text-center text-gray-600">{dept.totalReviews}</td>
                          <td className="py-2.5 text-center text-gray-600">{dept.totalReturns}</td>
                          <td className="py-2.5 pl-0 text-center">
                            <span
                              className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${
                                highestReturn
                                  ? 'bg-red-100 text-red-700'
                                  : dept.returnRate === 0
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-gray-100 text-gray-600'
                              }`}
                            >
                              {dept.returnRate}%
                            </span>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* Row 3: Monthly Trend + Risk Deadlines */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Monthly Trend */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">الترند الشهري للمقترحات</h2>
            {monthlyTrend.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">لا توجد بيانات كافية</p>
            ) : (
              <div>
                <div className="mb-3 flex items-center gap-4 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-3 w-3 rounded bg-primary-400" />
                    المُقدّمة
                  </span>
                  <span className="flex items-center gap-1">
                    <span className="inline-block h-3 w-3 rounded bg-emerald-400" />
                    المُعتمدة
                  </span>
                </div>
                <div className="flex items-end gap-3" style={{ height: 160 }}>
                  {monthlyTrend.map((m) => (
                    <div key={m.month} className="flex flex-1 flex-col items-center gap-1">
                      <div className="flex w-full items-end justify-center gap-1" style={{ height: 140 }}>
                        <div
                          className="w-5 rounded-t bg-primary-400"
                          style={{ height: `${(m.submitted / maxMonthly) * 130}px` }}
                          title={`المُقدّمة: ${m.submitted}`}
                        />
                        <div
                          className="w-5 rounded-t bg-emerald-400"
                          style={{ height: `${(m.approved / maxMonthly) * 130}px` }}
                          title={`المُعتمدة: ${m.approved}`}
                        />
                      </div>
                      <div className="text-center">
                        <span className="block text-[10px] text-gray-500">{m.label}</span>
                        <span className="block text-[10px] font-medium text-gray-700">
                          {m.submitted}/{m.approved}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Risk Deadlines */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-sm font-semibold text-gray-500">المنافسات القريبة والمخاطرة</h2>
            {riskDeadlines.length === 0 ? (
              <p className="py-8 text-center text-sm text-gray-400">لا توجد منافسات مفتوحة</p>
            ) : (
              <div className="space-y-3">
                {riskDeadlines.map((item) => (
                  <div
                    key={item.rfp.id}
                    className={`rounded-lg border p-3 ${
                      item.riskLevel === 'danger'
                        ? 'border-red-200 bg-red-50'
                        : item.riskLevel === 'warning'
                          ? 'border-amber-200 bg-amber-50'
                          : 'border-gray-200 bg-gray-50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <h3 className="truncate text-sm font-medium text-gray-900">
                          {item.rfp.title}
                        </h3>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span>{item.rfp.entity}</span>
                          <span className="font-medium text-gray-700">
                            {formatCurrency(item.rfp.budgetAmount)}
                          </span>
                        </div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-bold ${
                            item.riskLevel === 'danger'
                              ? 'bg-red-200 text-red-800'
                              : item.riskLevel === 'warning'
                                ? 'bg-amber-200 text-amber-800'
                                : 'bg-emerald-200 text-emerald-800'
                          }`}
                        >
                          {item.daysLeft > 0 ? `${item.daysLeft} يوم` : 'منتهي'}
                        </span>
                        <span className={`text-[10px] ${item.hasProposal ? 'text-emerald-600' : 'text-red-600'}`}>
                          {item.hasProposal ? 'يوجد مقترح' : 'لا يوجد مقترح'}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
