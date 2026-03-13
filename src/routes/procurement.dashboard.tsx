import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  purchaseRequests,
  procurementRFxList,
  procurementContracts,
  procurementApprovals,
  procurementActivities,
} from '~/lib/procurement-data'
import type { PipelineStage, PurchaseRequest } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/dashboard')({
  component: ProcurementDashboard,
})

const pipelineStages: { key: PipelineStage; label: string; color: string }[] = [
  { key: 'new', label: 'طلب جديد', color: 'bg-slate-500' },
  { key: 'approvals', label: 'موافقات', color: 'bg-amber-500' },
  { key: 'rfx_preparation', label: 'إعداد RFx', color: 'bg-blue-500' },
  { key: 'receiving_offers', label: 'استلام عروض', color: 'bg-cyan-500' },
  { key: 'evaluation', label: 'تقييم', color: 'bg-violet-500' },
  { key: 'awarding', label: 'ترسية', color: 'bg-fuchsia-500' },
  { key: 'contracting', label: 'تعاقد', color: 'bg-emerald-500' },
  { key: 'execution', label: 'تنفيذ', color: 'bg-green-600' },
]

function computeKpis() {
  const drafts = purchaseRequests.filter((r) => r.status === 'draft')
  const pendingApproval = purchaseRequests.filter((r) => r.status === 'pending_approval')
  const activeRfx = procurementRFxList.filter((r) => r.status === 'published' || r.status === 'evaluation')
  const now = new Date()
  const soon = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000)
  const contractsExpiringSoon = procurementContracts.filter((c) => {
    if (c.status !== 'active') return false
    const end = new Date(c.endDate)
    return end <= soon
  })
  const yearlySpend = procurementContracts
    .filter((c) => c.status === 'active')
    .reduce((sum, c) => sum + c.totalValue, 0)

  const completedRequests = purchaseRequests.filter((r) => r.status === 'completed')
  const avgCycleDays = completedRequests.length > 0
    ? Math.round(
        completedRequests.reduce((sum, r) => {
          const created = new Date(r.createdAt).getTime()
          const updated = new Date(r.updatedAt).getTime()
          return sum + (updated - created) / (1000 * 60 * 60 * 24)
        }, 0) / completedRequests.length,
      )
    : 0

  return { drafts, pendingApproval, activeRfx, contractsExpiringSoon, yearlySpend, avgCycleDays }
}

function getPipelineCounts() {
  const counts = new Map<PipelineStage, PurchaseRequest[]>()
  for (const stage of pipelineStages) {
    counts.set(stage.key, [])
  }
  for (const pr of purchaseRequests) {
    const list = counts.get(pr.pipelineStage) || []
    list.push(pr)
    counts.set(pr.pipelineStage, list)
  }
  return counts
}

function getUrgentActions() {
  const actions: {
    type: 'danger' | 'warning'
    text: string
    link: string
    buttonLabel: string
    entityRef: string
  }[] = []

  const now = Date.now()
  for (const appr of procurementApprovals.filter((a) => a.status === 'pending')) {
    const daysSince = Math.ceil((now - new Date(appr.createdAt).getTime()) / (1000 * 60 * 60 * 24))
    if (daysSince >= 3 || appr.priority === 'urgent') {
      actions.push({
        type: 'danger',
        text: `طلب ${appr.entityRef} بانتظار موافقتك منذ ${daysSince} أيام`,
        link: appr.entityType === 'purchase_request'
          ? '/procurement/requests'
          : appr.entityType === 'rfx'
            ? '/procurement/rfx'
            : '/procurement/contracts',
        buttonLabel: 'مراجعة',
        entityRef: appr.entityRef,
      })
    }
  }

  for (const rfx of procurementRFxList) {
    if (rfx.status === 'published') {
      const daysUntilClose = Math.ceil(
        (new Date(rfx.closingDate).getTime() - now) / (1000 * 60 * 60 * 24),
      )
      if (daysUntilClose <= 3 && daysUntilClose > 0) {
        actions.push({
          type: 'warning',
          text: `${rfx.referenceNumber} تنتهي مهلة التقديم خلال ${daysUntilClose * 24} ساعة`,
          link: '/procurement/rfx',
          buttonLabel: 'عرض',
          entityRef: rfx.referenceNumber,
        })
      }
    }
  }

  for (const cnt of procurementContracts) {
    if (cnt.status === 'active') {
      const daysUntilEnd = Math.ceil(
        (new Date(cnt.endDate).getTime() - now) / (1000 * 60 * 60 * 24),
      )
      if (daysUntilEnd <= 30 && daysUntilEnd > 0) {
        actions.push({
          type: 'warning',
          text: `عقد ${cnt.referenceNumber} ينتهي خلال ${daysUntilEnd} يوم بدون تجديد`,
          link: '/procurement/contracts',
          buttonLabel: 'متابعة',
          entityRef: cnt.referenceNumber,
        })
      }
    }
  }

  return actions.slice(0, 6)
}

function formatCurrency(value: number) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)} م.ر`
  }
  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(0)} ألف ر.س`
  }
  return `${value} ر.س`
}

function timeAgo(timestamp: string) {
  const diff = Date.now() - new Date(timestamp).getTime()
  const hours = Math.floor(diff / (1000 * 60 * 60))
  if (hours < 1) return 'منذ أقل من ساعة'
  if (hours < 24) return `منذ ${hours} ساعات`
  const days = Math.floor(hours / 24)
  if (days === 1) return 'أمس'
  if (days < 7) return `منذ ${days} أيام`
  return `منذ ${Math.floor(days / 7)} أسبوع`
}

function ProcurementDashboard() {
  const kpis = computeKpis()
  const pipeline = getPipelineCounts()
  const urgentActions = getUrgentActions()
  const [expandedStage, setExpandedStage] = useState<PipelineStage | null>(null)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">لوحة تحكم المشتريات</h1>
          <p className="mt-1 text-sm text-gray-500">
            نظرة شاملة على حالة طلبات الشراء والعقود والموافقات
          </p>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          <KpiCard
            title="طلبات قيد الإعداد"
            value={kpis.drafts.length}
            icon="📝"
            color="blue"
          />
          <KpiCard
            title="بانتظار الموافقة"
            value={kpis.pendingApproval.length}
            icon="⏳"
            color="orange"
            badge={kpis.pendingApproval.length > 5 ? kpis.pendingApproval.length : undefined}
          />
          <KpiCard
            title="RFx نشطة"
            value={kpis.activeRfx.length}
            icon="📨"
            color="green"
          />
          <KpiCard
            title="عقود تنتهي قريباً"
            value={kpis.contractsExpiringSoon.length}
            icon="⚠️"
            color={kpis.contractsExpiringSoon.length > 0 ? 'red' : 'gray'}
          />
          <KpiCard
            title="إجمالي الإنفاق (السنة)"
            value={formatCurrency(kpis.yearlySpend)}
            icon="💰"
            color="purple"
          />
          <KpiCard
            title="متوسط دورة الشراء"
            value={`${kpis.avgCycleDays} يوم`}
            icon="📊"
            color="gray"
          />
        </div>

        {/* Pipeline */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-4">
            <h2 className="text-lg font-bold text-gray-900">مسار دورة المشتريات</h2>
            <p className="mt-0.5 text-xs text-gray-500">اضغط على أي مرحلة لعرض الطلبات</p>
          </div>
          <div className="p-6">
            <div className="flex items-stretch gap-1">
              {pipelineStages.map((stage, idx) => {
                const items = pipeline.get(stage.key) || []
                const isExpanded = expandedStage === stage.key
                return (
                  <div key={stage.key} className="flex flex-1 flex-col items-center min-w-0">
                    <button
                      type="button"
                      onClick={() => setExpandedStage(isExpanded ? null : stage.key)}
                      className={`w-full rounded-lg border-2 px-2 py-4 text-center transition-all ${
                        isExpanded
                          ? 'border-gray-900 shadow-md scale-105'
                          : 'border-transparent hover:border-gray-300'
                      }`}
                    >
                      <div className={`mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-full text-white font-bold text-lg ${stage.color}`}>
                        {items.length}
                      </div>
                      <p className="text-[11px] font-medium text-gray-700 truncate">{stage.label}</p>
                    </button>
                    {idx < pipelineStages.length - 1 && (
                      <div className="hidden xl:block absolute" style={{ display: 'none' }} />
                    )}
                  </div>
                )
              })}
            </div>

            {/* Arrow connectors */}
            <div className="mt-2 flex items-center justify-center gap-0 px-4">
              {pipelineStages.map((stage, idx) => (
                <div key={stage.key} className="flex flex-1 items-center min-w-0">
                  <div className={`h-1 flex-1 rounded-full ${stage.color}`} style={{ opacity: 0.4 }} />
                  {idx < pipelineStages.length - 1 && (
                    <span className="text-gray-300 text-xs mx-0.5">←</span>
                  )}
                </div>
              ))}
            </div>

            {/* Expanded stage items */}
            {expandedStage && (
              <div className="mt-4 rounded-lg border border-gray-200 bg-gray-50 p-4">
                <h3 className="mb-3 text-sm font-bold text-gray-900">
                  {pipelineStages.find((s) => s.key === expandedStage)?.label} ({(pipeline.get(expandedStage) || []).length})
                </h3>
                <div className="space-y-2">
                  {(pipeline.get(expandedStage) || []).map((pr) => (
                    <div
                      key={pr.id}
                      className="flex items-center justify-between rounded-lg bg-white px-4 py-3 border border-gray-200"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-gray-900 truncate">{pr.title}</p>
                        <div className="mt-1 flex items-center gap-3 text-xs text-gray-500">
                          <span>{pr.referenceNumber}</span>
                          <span>·</span>
                          <span>{pr.department}</span>
                          <span>·</span>
                          <span>{formatCurrency(pr.estimatedValue)}</span>
                        </div>
                      </div>
                      <PriorityBadge priority={pr.priority} />
                    </div>
                  ))}
                  {(pipeline.get(expandedStage) || []).length === 0 && (
                    <p className="text-center text-sm text-gray-400 py-4">لا توجد طلبات في هذه المرحلة</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-3">
          {/* Urgent Actions */}
          <div className="lg:col-span-2">
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="border-b border-gray-200 px-6 py-4">
                <h2 className="text-lg font-bold text-gray-900">إجراءات عاجلة</h2>
              </div>
              <div className="divide-y divide-gray-100">
                {urgentActions.length > 0 ? (
                  urgentActions.map((action, i) => (
                    <div key={i} className="flex items-center gap-4 px-6 py-4">
                      <span
                        className={`flex h-3 w-3 shrink-0 rounded-full ${
                          action.type === 'danger' ? 'bg-red-500' : 'bg-yellow-500'
                        }`}
                      />
                      <p className="flex-1 text-sm text-gray-700">{action.text}</p>
                      <Link
                        to={action.link as any}
                        className={`shrink-0 rounded-lg px-4 py-1.5 text-xs font-medium transition-colors ${
                          action.type === 'danger'
                            ? 'bg-red-50 text-red-700 hover:bg-red-100'
                            : 'bg-yellow-50 text-yellow-700 hover:bg-yellow-100'
                        }`}
                      >
                        {action.buttonLabel}
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="p-8 text-center">
                    <span className="text-3xl">✅</span>
                    <p className="mt-2 text-sm text-gray-500">لا توجد إجراءات عاجلة حالياً</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Pending Approvals Quick View */}
          <div>
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-gray-200 px-4 py-3">
                <h2 className="text-base font-bold text-gray-900">الموافقات المعلّقة</h2>
                <Link
                  to="/procurement/approvals"
                  className="text-xs text-emerald-600 hover:text-emerald-700 font-medium"
                >
                  عرض الكل
                </Link>
              </div>
              <div className="divide-y divide-gray-100 max-h-[340px] overflow-y-auto">
                {procurementApprovals.filter((a) => a.status === 'pending').slice(0, 5).map((appr) => (
                  <div key={appr.id} className="px-4 py-3">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs font-medium text-gray-500">{appr.entityRef}</span>
                      <PriorityBadge priority={appr.priority} />
                    </div>
                    <p className="text-sm font-medium text-gray-900 truncate">{appr.entityTitle}</p>
                    <div className="mt-1 flex items-center justify-between text-xs text-gray-500">
                      <span>{appr.requestedBy}</span>
                      <span className="font-medium">{formatCurrency(appr.amount)}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Activity Feed */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="border-b border-gray-200 px-6 py-4">
            <h2 className="text-lg font-bold text-gray-900">النشاط الأخير</h2>
          </div>
          <div className="divide-y divide-gray-100">
            {procurementActivities.slice(0, 10).map((activity) => (
              <div key={activity.id} className="flex items-start gap-4 px-6 py-4">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg">
                  {activity.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-gray-700">
                    <span className="font-medium text-gray-900">{activity.userName}</span>
                    {' '}{activity.action}{' '}
                    <span className="font-medium text-emerald-700">{activity.entityRef}</span>
                  </p>
                  <p className="mt-0.5 text-xs text-gray-500 truncate">{activity.entityTitle}</p>
                </div>
                <span className="shrink-0 text-xs text-gray-400 whitespace-nowrap">
                  {timeAgo(activity.timestamp)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppLayout>
  )
}

function KpiCard({
  title,
  value,
  icon,
  color,
  badge,
}: {
  title: string
  value: number | string
  icon: string
  color: 'blue' | 'orange' | 'green' | 'red' | 'purple' | 'gray'
  badge?: number
}) {
  const colorClasses: Record<string, string> = {
    blue: 'bg-blue-50 border-blue-200',
    orange: 'bg-orange-50 border-orange-200',
    green: 'bg-emerald-50 border-emerald-200',
    red: 'bg-red-50 border-red-200',
    purple: 'bg-purple-50 border-purple-200',
    gray: 'bg-gray-50 border-gray-200',
  }

  return (
    <div className={`rounded-xl border p-4 ${colorClasses[color]} transition-shadow hover:shadow-sm`}>
      <div className="flex items-center justify-between mb-2">
        <span className="text-2xl">{icon}</span>
        <div className="flex items-center gap-2">
          <span className="text-2xl font-bold text-gray-900">{value}</span>
          {badge && (
            <span className="flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white">
              {badge}
            </span>
          )}
        </div>
      </div>
      <p className="text-xs font-medium text-gray-600">{title}</p>
    </div>
  )
}

function PriorityBadge({ priority }: { priority: 'low' | 'medium' | 'high' | 'urgent' }) {
  const config = {
    low: { label: 'منخفضة', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    medium: { label: 'متوسطة', classes: 'bg-blue-100 text-blue-700 border-blue-200' },
    high: { label: 'عالية', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
    urgent: { label: 'عاجلة', classes: 'bg-red-100 text-red-700 border-red-200' },
  }
  const { label, classes } = config[priority]
  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-bold ${classes}`}>
      {label}
    </span>
  )
}
