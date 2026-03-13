import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList, purchaseRequests } from '~/lib/procurement-data'
import type { RFxType, RFxStatus } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/rfx/')({
  component: RFxListPage,
})

const PAGE_SIZE = 6

const typeOptions: { value: RFxType | ''; label: string }[] = [
  { value: '', label: 'جميع الأنواع' },
  { value: 'RFP', label: 'RFP' },
  { value: 'RFQ', label: 'RFQ' },
  { value: 'RFI', label: 'RFI' },
  { value: 'مزاد عكسي', label: 'مزاد عكسي' },
]

const statusOptions: { value: RFxStatus | ''; label: string }[] = [
  { value: '', label: 'جميع الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'published', label: 'منشور' },
  { value: 'closed', label: 'مغلق' },
  { value: 'evaluation', label: 'قيد التقييم' },
]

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

function StatusBadge({ status }: { status: RFxStatus }) {
  const config: Record<RFxStatus, { label: string; classes: string }> = {
    draft: { label: 'مسودة', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    published: { label: 'منشور', classes: 'bg-green-100 text-green-700 border-green-200' },
    closed: { label: 'مغلق', classes: 'bg-red-100 text-red-700 border-red-200' },
    evaluation: { label: 'قيد التقييم', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${c.classes}`}>
      {c.label}
    </span>
  )
}

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function RFxListPage() {
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState<RFxType | ''>('')
  const [statusFilter, setStatusFilter] = useState<RFxStatus | ''>('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    let result = [...procurementRFxList]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.referenceNumber.toLowerCase().includes(q),
      )
    }
    if (typeFilter) result = result.filter((r) => r.type === typeFilter)
    if (statusFilter) result = result.filter((r) => r.status === statusFilter)
    return result
  }, [search, typeFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const prMap = new Map(purchaseRequests.map((pr) => [pr.id, pr]))

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">طلبات العروض — RFx</h1>
            <p className="mt-1 text-sm text-gray-500">
              {filtered.length} طلب عروض — إجمالي القيمة:{' '}
              {formatCurrency(filtered.reduce((s, r) => s + r.estimatedValue, 0))}
            </p>
          </div>
          <Link
            to="/procurement/rfx/new"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span className="text-lg">+</span>
            إنشاء RFx جديد
          </Link>
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              type="text"
              placeholder="بحث بالعنوان أو الرقم المرجعي..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="input-field"
            />
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {(search || typeFilter || statusFilter) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setTypeFilter(''); setStatusFilter(''); setPage(1) }}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                مسح الفلاتر
              </button>
            )}
          </div>
        </div>

        {/* Table */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الرقم</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">العنوان</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">النوع</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">طلب الشراء المرتبط</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الحالة</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الموعد النهائي</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">عدد العروض</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">القيمة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paged.map((rfx) => {
                  const linkedPR = prMap.get(rfx.linkedPurchaseRequestId)
                  return (
                    <tr key={rfx.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <Link
                          to="/procurement/rfx/$id"
                          params={{ id: rfx.id }}
                          className="font-medium text-emerald-700 hover:text-emerald-800"
                        >
                          {rfx.referenceNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          to="/procurement/rfx/$id"
                          params={{ id: rfx.id }}
                          className="font-medium text-gray-900 hover:text-emerald-700 transition-colors"
                        >
                          {rfx.title}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <TypeBadge type={rfx.type} />
                      </td>
                      <td className="px-4 py-3">
                        {linkedPR ? (
                          <Link
                            to="/procurement/requests/$id"
                            params={{ id: linkedPR.id }}
                            className="text-xs text-emerald-600 hover:text-emerald-700"
                          >
                            {linkedPR.referenceNumber}
                          </Link>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={rfx.status} />
                      </td>
                      <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                        {new Date(rfx.closingDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span className="font-medium text-gray-900">{rfx.responsesReceived}</span>
                        <span className="text-gray-400"> / {rfx.vendorsInvited}</span>
                      </td>
                      <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                        {formatCurrency(rfx.estimatedValue)}
                      </td>
                    </tr>
                  )
                })}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={8} className="px-4 py-12 text-center text-gray-400">
                      لا توجد نتائج مطابقة للفلاتر المحددة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-gray-200 px-6 py-3">
              <p className="text-xs text-gray-500">
                عرض {(safePage - 1) * PAGE_SIZE + 1}–{Math.min(safePage * PAGE_SIZE, filtered.length)} من {filtered.length}
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                >
                  السابق
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPage(p)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                      p === safePage
                        ? 'bg-emerald-600 text-white'
                        : 'border border-gray-300 text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-md border border-gray-300 px-3 py-1.5 text-xs font-medium text-gray-600 hover:bg-gray-50 disabled:opacity-40 transition-colors"
                >
                  التالي
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </AppLayout>
  )
}
