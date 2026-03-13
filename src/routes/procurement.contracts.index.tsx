import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementContracts, procurementVendors } from '~/lib/procurement-data'
import type { ContractStatus, ContractType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/contracts/')({
  component: ContractsListPage,
})

const PAGE_SIZE = 6

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function daysUntil(dateStr: string): number {
  const now = new Date()
  const end = new Date(dateStr)
  return Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
}

const statusOptions: { value: ContractStatus | ''; label: string }[] = [
  { value: '', label: 'جميع الحالات' },
  { value: 'active', label: 'نشط' },
  { value: 'expired', label: 'منتهي' },
  { value: 'negotiation', label: 'قيد التفاوض' },
]

const typeOptions: { value: ContractType | ''; label: string }[] = [
  { value: '', label: 'جميع الأنواع' },
  { value: 'توريد', label: 'توريد' },
  { value: 'خدمات', label: 'خدمات' },
  { value: 'استشارات', label: 'استشارات' },
  { value: 'صيانة', label: 'صيانة' },
  { value: 'اتفاقية إطارية', label: 'اتفاقية إطارية' },
]

function StatusBadge({ status, endDate }: { status: ContractStatus; endDate: string }) {
  const remaining = daysUntil(endDate)
  const expiringSoon = status === 'active' && remaining > 0 && remaining <= 30

  if (expiringSoon) {
    return (
      <span className="inline-flex items-center rounded-full border border-red-200 bg-red-100 px-2.5 py-0.5 text-[11px] font-bold text-red-700 animate-pulse">
        ينتهي قريباً ({remaining} يوم)
      </span>
    )
  }

  const config: Record<ContractStatus, { label: string; classes: string }> = {
    active: { label: 'نشط', classes: 'bg-green-100 text-green-700 border-green-200' },
    expired: { label: 'منتهي', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    negotiation: { label: 'قيد التفاوض', classes: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${c.classes}`}>
      {c.label}
    </span>
  )
}

function ContractsListPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<ContractStatus | ''>('')
  const [typeFilter, setTypeFilter] = useState<ContractType | ''>('')
  const [vendorFilter, setVendorFilter] = useState('')
  const [page, setPage] = useState(1)

  const uniqueVendors = useMemo(() => {
    const seen = new Map<string, string>()
    for (const c of procurementContracts) {
      if (!seen.has(c.vendorId)) seen.set(c.vendorId, c.vendorName)
    }
    return Array.from(seen, ([id, name]) => ({ id, name }))
  }, [])

  const filtered = useMemo(() => {
    let result = [...procurementContracts]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (c) =>
          c.title.toLowerCase().includes(q) ||
          c.referenceNumber.toLowerCase().includes(q),
      )
    }
    if (statusFilter) result = result.filter((c) => c.status === statusFilter)
    if (typeFilter) result = result.filter((c) => c.type === typeFilter)
    if (vendorFilter) result = result.filter((c) => c.vendorId === vendorFilter)
    return result
  }, [search, statusFilter, typeFilter, vendorFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">العقود</h1>
            <p className="mt-1 text-sm text-gray-500">
              {filtered.length} عقد — إجمالي القيمة:{' '}
              {formatCurrency(filtered.reduce((s, c) => s + c.totalValue, 0))}
            </p>
          </div>
          <Link
            to="/procurement/contracts/new"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span className="text-lg">+</span>
            عقد جديد
          </Link>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <input
              type="text"
              placeholder="بحث بالعنوان أو الرقم المرجعي..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="input-field"
            />
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={typeFilter}
              onChange={(e) => { setTypeFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {typeOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={vendorFilter}
              onChange={(e) => { setVendorFilter(e.target.value); setPage(1) }}
              className="input-field"
            >
              <option value="">جميع الموردين</option>
              {uniqueVendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
            {(search || statusFilter || typeFilter || vendorFilter) && (
              <button
                type="button"
                onClick={() => { setSearch(''); setStatusFilter(''); setTypeFilter(''); setVendorFilter(''); setPage(1) }}
                className="rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-600 hover:bg-gray-50 transition-colors"
              >
                مسح الفلاتر
              </button>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-right font-medium text-gray-500">رقم العقد</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">العنوان</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">المورد</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">النوع</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">القيمة</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">تاريخ البداية</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">تاريخ النهاية</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paged.map((contract) => (
                  <tr key={contract.id} className="hover:bg-gray-50 transition-colors cursor-pointer" onClick={() => {}}>
                    <td className="px-4 py-3">
                      <Link
                        to="/procurement/contracts/$id"
                        params={{ id: contract.id }}
                        className="font-medium text-emerald-700 hover:text-emerald-800"
                      >
                        {contract.referenceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        to="/procurement/contracts/$id"
                        params={{ id: contract.id }}
                        className="font-medium text-gray-900 hover:text-emerald-700 transition-colors"
                      >
                        {contract.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{contract.vendorName}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-bold text-gray-600">
                        {contract.type}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">
                      {formatCurrency(contract.totalValue)}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(contract.startDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                      {new Date(contract.endDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={contract.status} endDate={contract.endDate} />
                    </td>
                  </tr>
                ))}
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
