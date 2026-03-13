import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { purchaseRequests } from '~/lib/procurement-data'
import type { PurchaseRequestStatus, PurchaseRequestType, Department } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/requests/')({
  component: PurchaseRequestsList,
})

const PAGE_SIZE = 10

const statusOptions: { value: PurchaseRequestStatus | ''; label: string }[] = [
  { value: '', label: 'جميع الحالات' },
  { value: 'draft', label: 'مسودة' },
  { value: 'pending_approval', label: 'بانتظار الموافقة' },
  { value: 'approved', label: 'معتمد' },
  { value: 'in_progress', label: 'قيد التنفيذ' },
  { value: 'completed', label: 'مكتمل' },
  { value: 'rejected', label: 'مرفوض' },
]

const typeOptions: { value: PurchaseRequestType | ''; label: string }[] = [
  { value: '', label: 'جميع الأنواع' },
  { value: 'شراء مباشر', label: 'شراء مباشر' },
  { value: 'خدمة', label: 'خدمة' },
  { value: 'مشروع', label: 'مشروع' },
  { value: 'تجديد عقد', label: 'تجديد عقد' },
]

const deptOptions: { value: Department | ''; label: string }[] = [
  { value: '', label: 'جميع الأقسام' },
  { value: 'تقنية المعلومات', label: 'تقنية المعلومات' },
  { value: 'الموارد البشرية', label: 'الموارد البشرية' },
  { value: 'المالية', label: 'المالية' },
  { value: 'التشغيل', label: 'التشغيل' },
]

type SortKey = 'referenceNumber' | 'title' | 'estimatedValue' | 'createdAt' | 'status'

function StatusBadge({ status }: { status: PurchaseRequestStatus }) {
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
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${c.classes}`}>
      {c.label}
    </span>
  )
}

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function PurchaseRequestsList() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<PurchaseRequestStatus | ''>('')
  const [typeFilter, setTypeFilter] = useState<PurchaseRequestType | ''>('')
  const [deptFilter, setDeptFilter] = useState<Department | ''>('')
  const [sortKey, setSortKey] = useState<SortKey>('createdAt')
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    let result = [...purchaseRequests]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (r) =>
          r.title.toLowerCase().includes(q) ||
          r.referenceNumber.toLowerCase().includes(q) ||
          r.requestedBy.toLowerCase().includes(q),
      )
    }
    if (statusFilter) result = result.filter((r) => r.status === statusFilter)
    if (typeFilter) result = result.filter((r) => r.type === typeFilter)
    if (deptFilter) result = result.filter((r) => r.department === deptFilter)

    result.sort((a, b) => {
      let cmp = 0
      if (sortKey === 'estimatedValue') cmp = a.estimatedValue - b.estimatedValue
      else if (sortKey === 'createdAt') cmp = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
      else {
        const av = a[sortKey] as string
        const bv = b[sortKey] as string
        cmp = av.localeCompare(bv, 'ar')
      }
      return sortDir === 'asc' ? cmp : -cmp
    })
    return result
  }, [search, statusFilter, typeFilter, deptFilter, sortKey, sortDir])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  const SortIcon = ({ col }: { col: SortKey }) => {
    if (sortKey !== col) return <span className="text-gray-300 mr-1">⇅</span>
    return <span className="text-emerald-600 mr-1">{sortDir === 'asc' ? '↑' : '↓'}</span>
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">طلبات الشراء</h1>
            <p className="mt-1 text-sm text-gray-500">
              {filtered.length} طلب — إجمالي القيمة التقديرية:{' '}
              {formatCurrency(filtered.reduce((s, r) => s + r.estimatedValue, 0))}
            </p>
          </div>
          <Link
            to="/procurement/requests/new"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span className="text-lg">+</span>
            طلب شراء جديد
          </Link>
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <input
                type="text"
                placeholder="بحث بالعنوان أو الرقم..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1) }}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1) }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value as any); setPage(1) }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={deptFilter}
              onChange={(e) => { setDeptFilter(e.target.value as any); setPage(1) }}
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
            >
              {deptOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            {(search || statusFilter || typeFilter || deptFilter) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setStatusFilter(''); setTypeFilter(''); setDeptFilter(''); setPage(1) }}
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
                  <Th onClick={() => handleSort('referenceNumber')}>
                    رقم الطلب <SortIcon col="referenceNumber" />
                  </Th>
                  <Th onClick={() => handleSort('title')}>
                    العنوان <SortIcon col="title" />
                  </Th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">النوع</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">القسم</th>
                  <Th onClick={() => handleSort('estimatedValue')}>
                    القيمة التقديرية <SortIcon col="estimatedValue" />
                  </Th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">أسلوب التعاقد</th>
                  <Th onClick={() => handleSort('status')}>
                    الحالة <SortIcon col="status" />
                  </Th>
                  <Th onClick={() => handleSort('createdAt')}>
                    التاريخ <SortIcon col="createdAt" />
                  </Th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">المسؤول</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paged.map((pr) => (
                  <tr key={pr.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3">
                      <Link
                        to="/procurement/requests/$id"
                        params={{ id: pr.id }}
                        className="font-medium text-emerald-700 hover:text-emerald-800"
                      >
                        {pr.referenceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to="/procurement/requests/$id"
                        params={{ id: pr.id }}
                        className="font-medium text-gray-900 hover:text-emerald-700 transition-colors"
                      >
                        {pr.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{pr.type}</td>
                    <td className="px-4 py-3 text-gray-600">{pr.department}</td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                      {formatCurrency(pr.estimatedValue)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{pr.procurementMethod}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={pr.status} />
                    </td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">
                      {new Date(pr.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{pr.requestedBy}</td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={9} className="px-4 py-12 text-center text-gray-400">
                      لا توجد نتائج مطابقة للفلاتر المحددة
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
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

function Th({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) {
  return (
    <th
      className="px-4 py-3 text-right font-medium text-gray-500 cursor-pointer select-none hover:text-gray-700 transition-colors whitespace-nowrap"
      onClick={onClick}
    >
      {children}
    </th>
  )
}
