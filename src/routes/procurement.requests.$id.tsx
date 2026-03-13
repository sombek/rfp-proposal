import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { purchaseRequests, procurementApprovals, procurementActivities } from '~/lib/procurement-data'
import type { PurchaseRequestStatus } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/requests/$id')({
  component: PurchaseRequestDetail,
})

function StatusBadge({ status, large }: { status: PurchaseRequestStatus; large?: boolean }) {
  const config: Record<PurchaseRequestStatus, { label: string; classes: string }> = {
    draft: { label: 'مسودة', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    pending_approval: { label: 'بانتظار الموافقة', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
    approved: { label: 'معتمد', classes: 'bg-green-100 text-green-700 border-green-200' },
    in_progress: { label: 'قيد التنفيذ', classes: 'bg-blue-100 text-blue-700 border-blue-200' },
    completed: { label: 'مكتمل', classes: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
    rejected: { label: 'مرفوض', classes: 'bg-red-100 text-red-700 border-red-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border font-bold ${c.classes} ${large ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-[11px]'}`}>
      {c.label}
    </span>
  )
}

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

type Tab = 'details' | 'items' | 'attachments' | 'approvals' | 'activity'

function PurchaseRequestDetail() {
  const { id } = Route.useParams()
  const pr = purchaseRequests.find((r) => r.id === id)
  const [activeTab, setActiveTab] = useState<Tab>('details')

  if (!pr) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24">
          <span className="text-6xl mb-4">🔍</span>
          <h2 className="text-xl font-bold text-gray-900">طلب الشراء غير موجود</h2>
          <Link to="/procurement/requests" className="mt-4 text-sm text-emerald-600 hover:text-emerald-700">
            العودة لقائمة الطلبات
          </Link>
        </div>
      </AppLayout>
    )
  }

  const relatedApprovals = procurementApprovals.filter((a) => a.entityId === pr.id)
  const relatedActivities = procurementActivities.filter((a) => a.entityRef === pr.referenceNumber)

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'details', label: 'التفاصيل' },
    { key: 'items', label: 'البنود', count: pr.items.length },
    { key: 'attachments', label: 'المرفقات', count: pr.attachments },
    { key: 'approvals', label: 'الموافقات', count: relatedApprovals.length },
    { key: 'activity', label: 'النشاط', count: relatedActivities.length },
  ]

  const approvalSteps = getApprovalTimeline(pr.estimatedValue)

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/requests" className="hover:text-emerald-600 transition-colors">طلبات الشراء</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">{pr.referenceNumber}</span>
        </nav>

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{pr.title}</h1>
              <StatusBadge status={pr.status} large />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{pr.referenceNumber}</span>
              <span>·</span>
              <span>{pr.type}</span>
              <span>·</span>
              <span>{pr.department}</span>
              <span>·</span>
              <span className="font-medium text-gray-900">{formatCurrency(pr.estimatedValue)}</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {pr.status === 'draft' && (
              <>
                <button type="button" className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
                  إرسال للموافقة
                </button>
                <button type="button" className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors">
                  تعديل
                </button>
                <button type="button" className="rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
                  حذف
                </button>
              </>
            )}
            {pr.status === 'pending_approval' && (
              <>
                <button type="button" className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
                  موافقة
                </button>
                <button type="button" className="rounded-lg border border-red-300 px-5 py-2.5 text-sm font-medium text-red-600 hover:bg-red-50 transition-colors">
                  رفض
                </button>
                <button type="button" className="rounded-lg border border-orange-300 px-5 py-2.5 text-sm font-medium text-orange-600 hover:bg-orange-50 transition-colors">
                  طلب تعديل
                </button>
              </>
            )}
            {pr.status === 'approved' && (
              <Link
                to="/procurement/rfx/new"
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
              >
                إنشاء RFx ←
              </Link>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="border-b border-gray-200">
          <div className="flex gap-0">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative px-5 py-3 text-sm font-medium transition-colors ${
                  activeTab === tab.key
                    ? 'text-emerald-700 after:absolute after:bottom-0 after:right-0 after:left-0 after:h-0.5 after:bg-emerald-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab.label}
                {tab.count !== undefined && tab.count > 0 && (
                  <span className="mr-1.5 rounded-full bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600">
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {/* Tab Content */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {activeTab === 'details' && <DetailsTab pr={pr} />}
          {activeTab === 'items' && <ItemsTab pr={pr} />}
          {activeTab === 'attachments' && <AttachmentsTab count={pr.attachments} />}
          {activeTab === 'approvals' && <ApprovalsTab steps={approvalSteps} approvals={relatedApprovals} />}
          {activeTab === 'activity' && <ActivityTab activities={relatedActivities} />}
        </div>
      </div>
    </AppLayout>
  )
}

function DetailsTab({ pr }: { pr: (typeof purchaseRequests)[0] }) {
  return (
    <div className="p-6 space-y-6">
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        <InfoField label="رقم الطلب" value={pr.referenceNumber} />
        <InfoField label="نوع الطلب" value={pr.type} />
        <InfoField label="أسلوب التعاقد" value={pr.procurementMethod} />
        <InfoField label="القسم الطالب" value={pr.department} />
        <InfoField label="طالب الشراء" value={pr.requestedBy} />
        <InfoField label="القيمة التقديرية" value={formatCurrency(pr.estimatedValue)} highlight />
        <InfoField label="الأولوية" value={pr.priority === 'urgent' ? 'عاجلة' : pr.priority === 'high' ? 'عالية' : pr.priority === 'low' ? 'منخفضة' : 'متوسطة'} />
        <InfoField label="تاريخ الإنشاء" value={new Date(pr.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
        <InfoField label="تاريخ الاحتياج" value={new Date(pr.requiredDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold text-gray-700">الوصف</h3>
        <p className="text-sm leading-relaxed text-gray-600 bg-gray-50 rounded-lg p-4">{pr.description}</p>
      </div>
      <div>
        <h3 className="mb-2 text-sm font-bold text-gray-700">المبررات</h3>
        <p className="text-sm leading-relaxed text-gray-600 bg-gray-50 rounded-lg p-4">{pr.justification}</p>
      </div>
    </div>
  )
}

function InfoField({ label, value, highlight }: { label: string; value: string; highlight?: boolean }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>
      <p className={`text-sm font-medium ${highlight ? 'text-emerald-700 text-base' : 'text-gray-900'}`}>{value}</p>
    </div>
  )
}

function ItemsTab({ pr }: { pr: (typeof purchaseRequests)[0] }) {
  const total = pr.items.reduce((s, item) => s + item.quantity * item.estimatedUnitPrice, 0)
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-right font-medium text-gray-500 w-12">#</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">وصف البند</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الكمية</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الوحدة</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">السعر التقديري</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الإجمالي</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {pr.items.map((item, idx) => (
            <tr key={item.id} className="hover:bg-gray-50">
              <td className="px-6 py-3 text-gray-400">{idx + 1}</td>
              <td className="px-6 py-3 font-medium text-gray-900">{item.description}</td>
              <td className="px-6 py-3 text-gray-700">{item.quantity}</td>
              <td className="px-6 py-3 text-gray-700">{item.unit}</td>
              <td className="px-6 py-3 text-gray-700 whitespace-nowrap">{formatCurrency(item.estimatedUnitPrice)}</td>
              <td className="px-6 py-3 font-medium text-gray-900 whitespace-nowrap">{formatCurrency(item.quantity * item.estimatedUnitPrice)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr className="border-t-2 border-gray-300 bg-gray-50">
            <td colSpan={5} className="px-6 py-3 text-left font-bold text-gray-900">المجموع</td>
            <td className="px-6 py-3 font-bold text-emerald-700 whitespace-nowrap text-base">{formatCurrency(total)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  )
}

function AttachmentsTab({ count }: { count: number }) {
  if (count === 0) {
    return (
      <div className="p-12 text-center">
        <span className="text-5xl">📎</span>
        <p className="mt-4 text-sm text-gray-500">لا توجد مرفقات</p>
      </div>
    )
  }
  const mockFiles = Array.from({ length: count }, (_, i) => ({
    id: `file-${i}`,
    name: ['كراسة الشروط.pdf', 'المواصفات الفنية.docx', 'جدول الكميات.xlsx', 'خطاب الطلب.pdf', 'عرض سعر مبدئي.pdf'][i % 5],
    size: [1.2, 0.8, 0.3, 0.5, 2.1][i % 5],
    type: ['PDF', 'Word', 'Excel', 'PDF', 'PDF'][i % 5],
  }))

  return (
    <div className="p-6">
      <div className="space-y-3">
        {mockFiles.map((file) => (
          <div key={file.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 hover:bg-gray-50 transition-colors">
            <div className="flex items-center gap-3">
              <span className="text-2xl">
                {file.type === 'PDF' ? '📄' : file.type === 'Word' ? '📝' : '📊'}
              </span>
              <div>
                <p className="text-sm font-medium text-gray-900">{file.name}</p>
                <p className="text-xs text-gray-400">{file.size} MB</p>
              </div>
            </div>
            <button type="button" className="text-xs font-medium text-emerald-600 hover:text-emerald-700">
              تحميل
            </button>
          </div>
        ))}
      </div>
    </div>
  )
}

function getApprovalTimeline(value: number) {
  const steps = [
    { role: 'مدير القسم', name: 'محمد العتيبي', type: 'إلزامية' as const },
    { role: 'المشتريات', name: 'سارة القحطاني', type: 'إلزامية' as const },
  ]
  if (value >= 100_000) steps.push({ role: 'المالية', name: 'خالد الدوسري', type: 'إلزامية' })
  if (value >= 500_000) steps.push({ role: 'القانونية', name: 'نورة الشمري', type: 'إلزامية' })
  if (value >= 2_000_000) steps.push({ role: 'المدير العام', name: 'فهد الحربي', type: 'إلزامية' })
  return steps
}

function ApprovalsTab({ steps, approvals }: {
  steps: ReturnType<typeof getApprovalTimeline>
  approvals: (typeof procurementApprovals)
}) {
  return (
    <div className="p-6">
      <h3 className="mb-4 text-sm font-bold text-gray-700">مسار الموافقات</h3>
      <div className="relative">
        {steps.map((step, idx) => {
          const approval = approvals.find((a) => a.assignedTo === step.name)
          const isDone = approval?.status === 'approved'
          const isPending = approval?.status === 'pending'
          const isLast = idx === steps.length - 1

          return (
            <div key={idx} className="flex gap-4 pb-8 last:pb-0">
              {/* Timeline line & dot */}
              <div className="flex flex-col items-center">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold ${
                  isDone
                    ? 'border-emerald-500 bg-emerald-500 text-white'
                    : isPending
                      ? 'border-orange-400 bg-orange-50 text-orange-600'
                      : 'border-gray-300 bg-white text-gray-400'
                }`}>
                  {isDone ? '✓' : idx + 1}
                </div>
                {!isLast && (
                  <div className={`w-0.5 flex-1 mt-1 ${isDone ? 'bg-emerald-400' : 'bg-gray-200'}`} />
                )}
              </div>
              {/* Content */}
              <div className="flex-1 pb-2">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{step.role}</p>
                    <p className="text-xs text-gray-500">{step.name} — {step.type}</p>
                  </div>
                  {isDone && (
                    <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                      تمت الموافقة
                    </span>
                  )}
                  {isPending && (
                    <span className="rounded-full bg-orange-100 border border-orange-200 px-2.5 py-0.5 text-[10px] font-bold text-orange-700">
                      بانتظار الموافقة
                    </span>
                  )}
                  {!isDone && !isPending && (
                    <span className="rounded-full bg-gray-100 border border-gray-200 px-2.5 py-0.5 text-[10px] font-bold text-gray-500">
                      لم يبدأ
                    </span>
                  )}
                </div>
                {approval?.notes && (
                  <p className="mt-1 text-xs text-gray-500 bg-gray-50 rounded p-2">{approval.notes}</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

function ActivityTab({ activities }: { activities: (typeof procurementActivities) }) {
  if (activities.length === 0) {
    return (
      <div className="p-12 text-center">
        <span className="text-5xl">📜</span>
        <p className="mt-4 text-sm text-gray-500">لا يوجد نشاط مسجل بعد</p>
      </div>
    )
  }

  return (
    <div className="divide-y divide-gray-100">
      {activities.map((act) => (
        <div key={act.id} className="flex items-start gap-4 px-6 py-4">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg">
            {act.icon}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm text-gray-700">
              <span className="font-medium text-gray-900">{act.userName}</span>
              {' '}{act.action}
            </p>
            <p className="mt-0.5 text-xs text-gray-500">{act.entityTitle}</p>
          </div>
          <span className="shrink-0 text-xs text-gray-400 whitespace-nowrap">
            {new Date(act.timestamp).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
          </span>
        </div>
      ))}
    </div>
  )
}
