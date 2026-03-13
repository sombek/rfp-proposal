import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  procurementApprovals,
  purchaseRequests,
  procurementUsers,
} from '~/lib/procurement-data'
import type {
  ProcurementApproval,
  ApprovalEntityType,
  ApprovalStatus,
  PurchaseRequestItem,
} from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/approvals')({
  component: ApprovalsPage,
})

// --- helpers ---

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function daysAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24))
}

function entityIcon(type: ApprovalEntityType) {
  if (type === 'purchase_request') return '📋'
  if (type === 'rfx') return '📨'
  return '📝'
}

function entityLabel(type: ApprovalEntityType) {
  if (type === 'purchase_request') return 'طلب شراء'
  if (type === 'rfx') return 'طلب عروض'
  return 'عقد'
}

function priorityBadge(p: ProcurementApproval['priority']) {
  const map: Record<string, { bg: string; text: string; label: string }> = {
    urgent: { bg: 'bg-red-100', text: 'text-red-700', label: 'عاجل' },
    high: { bg: 'bg-orange-100', text: 'text-orange-700', label: 'عالي' },
    medium: { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'متوسط' },
    low: { bg: 'bg-gray-100', text: 'text-gray-600', label: 'منخفض' },
  }
  const s = map[p]
  return (
    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${s.bg} ${s.text}`}>
      {s.label}
    </span>
  )
}

function ageBgClass(days: number) {
  if (days > 5) return 'bg-red-50 border-red-200'
  if (days >= 2) return 'bg-yellow-50 border-yellow-200'
  return 'bg-white border-gray-200'
}

function getApprovalSteps(amount: number) {
  if (amount < 100_000) return 2
  if (amount < 500_000) return 3
  if (amount < 2_000_000) return 4
  return 5
}

const stepDefinitions = [
  { name: 'المراجعة الأولية', role: 'مشتري' },
  { name: 'موافقة مدير القسم', role: 'مدير' },
  { name: 'المراجعة المالية', role: 'مالي' },
  { name: 'المراجعة القانونية', role: 'قانوني' },
  { name: 'اعتماد الإدارة العليا', role: 'مدير عام' },
]

type TimelineStepStatus = 'approved' | 'rejected' | 'pending' | 'not_reached'

interface TimelineStep {
  name: string
  role: string
  status: TimelineStepStatus
  date?: string
  comment?: string
}

function buildTimeline(approval: ProcurementApproval): TimelineStep[] {
  const count = getApprovalSteps(approval.amount)
  const steps: TimelineStep[] = []
  const currentStep = Math.max(0, count - 2)

  for (let i = 0; i < count; i++) {
    const def = stepDefinitions[i]
    if (i < currentStep) {
      steps.push({
        ...def,
        status: 'approved',
        date: new Date(
          new Date(approval.createdAt).getTime() + i * 86400000,
        ).toLocaleDateString('ar-SA'),
        comment: 'تمت الموافقة',
      })
    } else if (i === currentStep) {
      steps.push({ ...def, status: 'pending' })
    } else {
      steps.push({ ...def, status: 'not_reached' })
    }
  }
  return steps
}

// mock history
const approvalHistory: {
  id: string
  date: string
  entityType: ApprovalEntityType
  entityRef: string
  entityTitle: string
  decision: 'approved' | 'rejected'
  comment: string
}[] = [
  { id: 'h1', date: '2024-03-08', entityType: 'purchase_request', entityRef: 'PR-2024-008', entityTitle: 'خدمات حوسبة سحابية — AWS Reserved', decision: 'approved', comment: 'موافق — الحجز المسبق يوفر التكاليف' },
  { id: 'h2', date: '2024-03-07', entityType: 'contract', entityRef: 'CNT-2024-003', entityTitle: 'عقد خدمات حوسبة سحابية — AWS', decision: 'approved', comment: 'تمت المراجعة واعتماد البنود' },
  { id: 'h3', date: '2024-03-06', entityType: 'purchase_request', entityRef: 'PR-2024-011', entityTitle: 'خدمات نظافة وتعقيم المباني', decision: 'rejected', comment: 'المبررات غير كافية — يرجى إعادة التقييم' },
  { id: 'h4', date: '2024-03-05', entityType: 'rfx', entityRef: 'RFX-2024-002', entityTitle: 'طلب عروض أسعار لتوريد أثاث مكتبي', decision: 'approved', comment: 'كراسة الشروط مكتملة' },
  { id: 'h5', date: '2024-03-03', entityType: 'purchase_request', entityRef: 'PR-2024-005', entityTitle: 'شراء برنامج إدارة المشاريع', decision: 'approved', comment: 'ضمن الميزانية المعتمدة' },
  { id: 'h6', date: '2024-03-01', entityType: 'contract', entityRef: 'CNT-2024-001', entityTitle: 'عقد توريد أجهزة حاسب آلي', decision: 'approved', comment: 'تم التحقق من جميع الشروط التعاقدية' },
]

// --- components ---

function ApprovalTimeline({ steps }: { steps: TimelineStep[] }) {
  return (
    <div className="relative pr-4">
      {steps.map((step, i) => {
        const isLast = i === steps.length - 1
        let icon: string
        let ringColor: string
        let lineColor: string

        switch (step.status) {
          case 'approved':
            icon = '✅'
            ringColor = 'bg-emerald-100 ring-emerald-300'
            lineColor = 'bg-emerald-300'
            break
          case 'rejected':
            icon = '❌'
            ringColor = 'bg-red-100 ring-red-300'
            lineColor = 'bg-red-300'
            break
          case 'pending':
            icon = '🔵'
            ringColor = 'bg-blue-100 ring-blue-300 animate-pulse'
            lineColor = 'bg-gray-200'
            break
          default:
            icon = '⚪'
            ringColor = 'bg-gray-100 ring-gray-200'
            lineColor = 'bg-gray-200'
        }

        return (
          <div key={i} className="relative flex gap-4 pb-6">
            {!isLast && (
              <div
                className={`absolute right-[18px] top-10 h-[calc(100%-2rem)] w-0.5 ${lineColor}`}
              />
            )}
            <div
              className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-2 ${ringColor}`}
            >
              <span className="text-sm">{icon}</span>
            </div>
            <div className="min-w-0 flex-1 pt-1">
              <p className="text-sm font-semibold text-gray-900">{step.name}</p>
              <p className="text-xs text-gray-500">{step.role}</p>
              {step.date && (
                <p className="mt-1 text-xs text-gray-400">{step.date}</p>
              )}
              {step.comment && (
                <p className="mt-0.5 text-xs text-emerald-600">{step.comment}</p>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}

function ReviewPanel({
  approval,
  onClose,
}: {
  approval: ProcurementApproval
  onClose: () => void
}) {
  const [comment, setComment] = useState('')
  const [action, setAction] = useState<string | null>(null)
  const [delegateTo, setDelegateTo] = useState('')
  const [showDelegateDropdown, setShowDelegateDropdown] = useState(false)

  const pr =
    approval.entityType === 'purchase_request'
      ? purchaseRequests.find((p) => p.id === approval.entityId)
      : null

  const timelineSteps = buildTimeline(approval)
  const age = daysAgo(approval.createdAt)

  const handleAction = (type: string) => {
    if (type === 'rejected' && !comment.trim()) {
      setAction('rejected')
      return
    }
    setAction(type)
  }

  return (
    <>
      <div
        className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="fixed inset-y-0 left-0 z-50 flex w-full max-w-2xl flex-col bg-white shadow-2xl">
        {/* header */}
        <div className="flex items-center justify-between border-b border-gray-200 bg-emerald-50 px-6 py-4">
          <div className="flex items-center gap-3">
            <span className="text-2xl">{entityIcon(approval.entityType)}</span>
            <div>
              <p className="text-sm text-emerald-600 font-medium">
                {approval.entityRef}
              </p>
              <h2 className="text-base font-bold text-gray-900 leading-tight">
                {approval.entityTitle}
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-600 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* summary cards */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">النوع</p>
              <p className="text-sm font-semibold text-gray-900">
                {entityLabel(approval.entityType)}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">مقدم الطلب</p>
              <p className="text-sm font-semibold text-gray-900">
                {approval.requestedBy}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">المبلغ</p>
              <p className="text-sm font-bold text-emerald-700">
                {formatCurrency(approval.amount)}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">الأولوية</p>
              <div className="mt-1">{priorityBadge(approval.priority)}</div>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">تاريخ الطلب</p>
              <p className="text-sm font-semibold text-gray-900">
                {new Date(approval.createdAt).toLocaleDateString('ar-SA')}
              </p>
            </div>
            <div className="rounded-lg border border-gray-200 p-3">
              <p className="text-xs text-gray-500">العمر</p>
              <p
                className={`text-sm font-semibold ${age > 5 ? 'text-red-600' : age >= 2 ? 'text-yellow-600' : 'text-gray-900'}`}
              >
                منذ {age} أيام
              </p>
            </div>
          </div>

          {approval.notes && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <p className="text-xs font-semibold text-emerald-700 mb-1">
                ملاحظات
              </p>
              <p className="text-sm text-emerald-800">{approval.notes}</p>
            </div>
          )}

          {/* items table for purchase_request */}
          {pr && pr.items.length > 0 && (
            <div>
              <h3 className="mb-3 text-sm font-bold text-gray-900">
                بنود الطلب
              </h3>
              <div className="overflow-hidden rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50">
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600">
                        البند
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600">
                        الكمية
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600">
                        الوحدة
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600">
                        سعر الوحدة
                      </th>
                      <th className="px-4 py-2.5 text-right text-xs font-semibold text-gray-600">
                        الإجمالي
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {pr.items.map((item: PurchaseRequestItem) => (
                      <tr
                        key={item.id}
                        className="border-t border-gray-100 hover:bg-gray-50"
                      >
                        <td className="px-4 py-2 text-gray-900">
                          {item.description}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {item.quantity}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {item.unit}
                        </td>
                        <td className="px-4 py-2 text-gray-600">
                          {formatCurrency(item.estimatedUnitPrice)}
                        </td>
                        <td className="px-4 py-2 font-semibold text-gray-900">
                          {formatCurrency(
                            item.quantity * item.estimatedUnitPrice,
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-200 bg-gray-50">
                      <td
                        colSpan={4}
                        className="px-4 py-2 text-sm font-bold text-gray-900"
                      >
                        الإجمالي
                      </td>
                      <td className="px-4 py-2 text-sm font-bold text-emerald-700">
                        {formatCurrency(
                          pr.items.reduce(
                            (sum: number, it: PurchaseRequestItem) =>
                              sum + it.quantity * it.estimatedUnitPrice,
                            0,
                          ),
                        )}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* approval timeline */}
          <div>
            <h3 className="mb-3 text-sm font-bold text-gray-900">
              مسار الموافقات ({getApprovalSteps(approval.amount)} خطوات)
            </h3>
            <div className="rounded-lg border border-gray-200 p-4">
              <ApprovalTimeline steps={timelineSteps} />
            </div>
          </div>

          {/* comment */}
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-gray-900">
              التعليق
              {action === 'rejected' && !comment.trim() && (
                <span className="text-red-500 text-xs font-normal mr-2">
                  * مطلوب عند الرفض
                </span>
              )}
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={3}
              className="input-field resize-none"
              placeholder="أدخل تعليقك هنا..."
            />
          </div>

          {/* delegate dropdown */}
          {showDelegateDropdown && (
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-gray-900">
                تحويل إلى
              </label>
              <select
                value={delegateTo}
                onChange={(e) => setDelegateTo(e.target.value)}
                className="input-field"
              >
                <option value="">اختر المستخدم...</option>
                {procurementUsers
                  .filter((u) => u.id !== approval.assignedTo)
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} — {u.role}
                    </option>
                  ))}
              </select>
            </div>
          )}
        </div>

        {/* actions */}
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
          {action ? (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-center">
              <p className="text-sm font-semibold text-emerald-700">
                {action === 'approved' && '✅ تمت الموافقة بنجاح'}
                {action === 'rejected' &&
                  (comment.trim()
                    ? '❌ تم رفض الطلب'
                    : '⚠️ يجب إدخال تعليق لتأكيد الرفض')}
                {action === 'revision' && '↩️ تم طلب تعديل'}
                {action === 'delegated' && '➡️ تم تحويل الطلب'}
              </p>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => handleAction('approved')}
                className="flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
              >
                <span>✅</span> موافقة
              </button>
              <button
                onClick={() => handleAction('rejected')}
                className="flex items-center gap-1.5 rounded-lg bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 transition-colors"
              >
                <span>❌</span> رفض
              </button>
              <button
                onClick={() => handleAction('revision')}
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
              >
                <span>↩️</span> طلب تعديل
              </button>
              <button
                onClick={() => setShowDelegateDropdown(!showDelegateDropdown)}
                className="flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition-colors"
              >
                <span>➡️</span> تحويل
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

// --- main ---

function ApprovalsPage() {
  const [tab, setTab] = useState<'pending' | 'history'>('pending')
  const [selectedApproval, setSelectedApproval] =
    useState<ProcurementApproval | null>(null)

  // history filters
  const [historyDecision, setHistoryDecision] = useState<
    'approved' | 'rejected' | ''
  >('')
  const [historyEntityType, setHistoryEntityType] = useState<
    ApprovalEntityType | ''
  >('')

  const pendingApprovals = useMemo(
    () => procurementApprovals.filter((a) => a.status === 'pending'),
    [],
  )

  const filteredHistory = useMemo(() => {
    return approvalHistory.filter((h) => {
      if (historyDecision && h.decision !== historyDecision) return false
      if (historyEntityType && h.entityType !== historyEntityType) return false
      return true
    })
  }, [historyDecision, historyEntityType])

  return (
    <AppLayout>
      <div className="mx-auto max-w-6xl">
        {/* header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">الموافقات</h1>
          <p className="mt-1 text-sm text-gray-500">
            مراجعة واعتماد طلبات الشراء والعروض والعقود
          </p>
        </div>

        {/* stats */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <p className="text-xs text-gray-500">بانتظار الموافقة</p>
            <p className="mt-1 text-2xl font-bold text-gray-900">
              {pendingApprovals.length}
            </p>
          </div>
          <div className="rounded-xl border border-red-200 bg-red-50 p-4">
            <p className="text-xs text-red-600">عاجل</p>
            <p className="mt-1 text-2xl font-bold text-red-700">
              {pendingApprovals.filter((a) => a.priority === 'urgent').length}
            </p>
          </div>
          <div className="rounded-xl border border-yellow-200 bg-yellow-50 p-4">
            <p className="text-xs text-yellow-600">متأخرة (&gt; 5 أيام)</p>
            <p className="mt-1 text-2xl font-bold text-yellow-700">
              {pendingApprovals.filter((a) => daysAgo(a.createdAt) > 5).length}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4">
            <p className="text-xs text-emerald-600">إجمالي المبالغ المعلّقة</p>
            <p className="mt-1 text-lg font-bold text-emerald-700">
              {formatCurrency(
                pendingApprovals.reduce((s, a) => s + a.amount, 0),
              )}
            </p>
          </div>
        </div>

        {/* tabs */}
        <div className="mb-6 flex gap-1 rounded-lg bg-gray-100 p-1">
          <button
            onClick={() => setTab('pending')}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'pending'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            بانتظار موافقتي
            <span className="mr-2 inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-100 px-1.5 text-[11px] font-bold text-emerald-700">
              {pendingApprovals.length}
            </span>
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex-1 rounded-md px-4 py-2.5 text-sm font-semibold transition-colors ${
              tab === 'history'
                ? 'bg-white text-emerald-700 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            سجل الموافقات
          </button>
        </div>

        {/* tab: pending */}
        {tab === 'pending' && (
          <div className="space-y-3">
            {pendingApprovals.length === 0 ? (
              <div className="rounded-xl border border-gray-200 bg-white py-16 text-center">
                <p className="text-4xl mb-3">✅</p>
                <p className="text-sm text-gray-500">
                  لا توجد موافقات معلّقة حالياً
                </p>
              </div>
            ) : (
              pendingApprovals.map((approval) => {
                const age = daysAgo(approval.createdAt)
                return (
                  <button
                    key={approval.id}
                    onClick={() => setSelectedApproval(approval)}
                    className={`w-full rounded-xl border p-4 text-right transition-all hover:shadow-md ${ageBgClass(age)}`}
                  >
                    <div className="flex items-start gap-4">
                      <span className="mt-0.5 text-2xl">
                        {entityIcon(approval.entityType)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-medium text-emerald-600">
                            {approval.entityRef}
                          </span>
                          {priorityBadge(approval.priority)}
                        </div>
                        <p className="mt-1 text-sm font-bold text-gray-900 leading-relaxed">
                          {approval.entityTitle}
                        </p>
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-gray-500">
                          <span>مقدم الطلب: {approval.requestedBy}</span>
                          <span>
                            المبلغ:{' '}
                            <span className="font-semibold text-gray-700">
                              {formatCurrency(approval.amount)}
                            </span>
                          </span>
                          <span>
                            {new Date(
                              approval.createdAt,
                            ).toLocaleDateString('ar-SA')}
                          </span>
                          <span
                            className={`font-semibold ${age > 5 ? 'text-red-600' : age >= 2 ? 'text-yellow-600' : 'text-gray-500'}`}
                          >
                            منذ {age} أيام
                          </span>
                        </div>
                        {approval.notes && (
                          <p className="mt-1.5 text-xs text-gray-400 truncate">
                            💬 {approval.notes}
                          </p>
                        )}
                      </div>
                      <div className="shrink-0 text-gray-300">
                        <svg
                          className="h-5 w-5 rotate-180"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M9 5l7 7-7 7"
                          />
                        </svg>
                      </div>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        )}

        {/* tab: history */}
        {tab === 'history' && (
          <div>
            {/* filters */}
            <div className="mb-4 flex flex-wrap gap-3">
              <select
                value={historyDecision}
                onChange={(e) =>
                  setHistoryDecision(
                    e.target.value as 'approved' | 'rejected' | '',
                  )
                }
                className="input-field w-auto"
              >
                <option value="">جميع القرارات</option>
                <option value="approved">موافقة</option>
                <option value="rejected">رفض</option>
              </select>
              <select
                value={historyEntityType}
                onChange={(e) =>
                  setHistoryEntityType(
                    e.target.value as ApprovalEntityType | '',
                  )
                }
                className="input-field w-auto"
              >
                <option value="">جميع الأنواع</option>
                <option value="purchase_request">طلب شراء</option>
                <option value="rfx">طلب عروض</option>
                <option value="contract">عقد</option>
              </select>
            </div>

            <div className="overflow-hidden rounded-xl border border-gray-200 bg-white">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-gray-50 text-xs font-semibold text-gray-600">
                    <th className="px-4 py-3 text-right">التاريخ</th>
                    <th className="px-4 py-3 text-right">النوع</th>
                    <th className="px-4 py-3 text-right">الرقم</th>
                    <th className="px-4 py-3 text-right">العنوان</th>
                    <th className="px-4 py-3 text-right">القرار</th>
                    <th className="px-4 py-3 text-right">التعليق</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredHistory.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-4 py-12 text-center text-gray-400"
                      >
                        لا توجد نتائج
                      </td>
                    </tr>
                  ) : (
                    filteredHistory.map((h) => (
                      <tr
                        key={h.id}
                        className="border-t border-gray-100 hover:bg-gray-50"
                      >
                        <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                          {new Date(h.date).toLocaleDateString('ar-SA')}
                        </td>
                        <td className="px-4 py-3">
                          <span className="inline-flex items-center gap-1.5">
                            <span>{entityIcon(h.entityType)}</span>
                            <span className="text-gray-600">
                              {entityLabel(h.entityType)}
                            </span>
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-emerald-600 whitespace-nowrap">
                          {h.entityRef}
                        </td>
                        <td className="px-4 py-3 text-gray-900 font-medium">
                          {h.entityTitle}
                        </td>
                        <td className="px-4 py-3">
                          {h.decision === 'approved' ? (
                            <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                              موافقة ✅
                            </span>
                          ) : (
                            <span className="inline-block rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-semibold text-red-700">
                              رفض ❌
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs text-gray-500 max-w-[200px] truncate">
                          {h.comment}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* review panel */}
        {selectedApproval && (
          <ReviewPanel
            approval={selectedApproval}
            onClose={() => setSelectedApproval(null)}
          />
        )}
      </div>
    </AppLayout>
  )
}
