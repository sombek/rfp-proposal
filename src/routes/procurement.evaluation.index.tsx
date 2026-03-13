import { createFileRoute, Link } from '@tanstack/react-router'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList } from '~/lib/procurement-data'
import type { RFxType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/evaluation/')({
  component: EvaluationListPage,
})

type EvalStatus = 'not_started' | 'technical' | 'financial' | 'completed'

const evalStatusConfig: Record<EvalStatus, { label: string; classes: string }> = {
  not_started: { label: 'لم يبدأ', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
  technical: { label: 'قيد التقييم الفني', classes: 'bg-blue-100 text-blue-700 border-blue-200' },
  financial: { label: 'قيد التقييم المالي', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
  completed: { label: 'مكتمل', classes: 'bg-green-100 text-green-700 border-green-200' },
}

const mockEvalStatuses: Record<string, EvalStatus> = {
  'rfx-3': 'technical',
  'rfx-4': 'not_started',
}

function TypeBadge({ type }: { type: RFxType }) {
  const config: Record<RFxType, string> = {
    RFP: 'bg-blue-100 text-blue-700 border-blue-200',
    RFQ: 'bg-green-100 text-green-700 border-green-200',
    RFI: 'bg-gray-100 text-gray-600 border-gray-200',
    'مزاد عكسي': 'bg-purple-100 text-purple-700 border-purple-200',
  }
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${config[type]}`}>
      {type}
    </span>
  )
}

function EvalStatusBadge({ status }: { status: EvalStatus }) {
  const c = evalStatusConfig[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${c.classes}`}>
      {c.label}
    </span>
  )
}

function EvaluationListPage() {
  const evaluable = procurementRFxList.filter(
    (r) => r.status === 'closed' || r.status === 'evaluation',
  )

  return (
    <AppLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">تقييم العروض</h1>
          <p className="mt-1 text-sm text-gray-500">
            {evaluable.length} منافسة جاهزة للتقييم
          </p>
        </div>

        {evaluable.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white py-20 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-3xl">
              ⚖️
            </div>
            <p className="text-lg font-medium text-gray-500">لا توجد منافسات جاهزة للتقييم</p>
            <p className="mt-1 text-sm text-gray-400">سيتم عرض المنافسات هنا بعد إغلاق باب استقبال العروض</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {evaluable.map((rfx) => {
              const evalStatus = mockEvalStatuses[rfx.id] || 'not_started'
              return (
                <Link
                  key={rfx.id}
                  to="/procurement/evaluation/$id"
                  params={{ id: rfx.id }}
                  className="group rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-all hover:border-emerald-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <span className="font-mono">{rfx.referenceNumber}</span>
                        <TypeBadge type={rfx.type} />
                      </div>
                      <h3 className="mt-1.5 text-sm font-bold text-gray-900 group-hover:text-emerald-700 transition-colors">
                        {rfx.title}
                      </h3>
                    </div>
                    <EvalStatusBadge status={evalStatus} />
                  </div>

                  <div className="mt-4 grid grid-cols-3 gap-3 rounded-lg bg-gray-50 p-3">
                    <div className="text-center">
                      <p className="text-[11px] text-gray-400">تاريخ الإغلاق</p>
                      <p className="mt-0.5 text-xs font-semibold text-gray-700">
                        {new Date(rfx.closingDate).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] text-gray-400">العروض المستلمة</p>
                      <p className="mt-0.5 text-xs font-semibold text-gray-700">
                        {rfx.responsesReceived} <span className="text-gray-400">/ {rfx.vendorsInvited}</span>
                      </p>
                    </div>
                    <div className="text-center">
                      <p className="text-[11px] text-gray-400">القيمة التقديرية</p>
                      <p className="mt-0.5 text-xs font-semibold text-gray-700">
                        {rfx.estimatedValue.toLocaleString('ar-SA') + ' ر.س'}
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end text-xs font-medium text-emerald-600 group-hover:text-emerald-700">
                    الدخول للتقييم ←
                  </div>
                </Link>
              )
            })}
          </div>
        )}
      </div>
    </AppLayout>
  )
}
