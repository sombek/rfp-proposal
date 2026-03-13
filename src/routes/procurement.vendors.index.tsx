import { createFileRoute, Link } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementVendors } from '~/lib/procurement-data'
import type { VendorClassification, VendorRegion } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/vendors/')({
  component: VendorsListPage,
})

const PAGE_SIZE = 10

type VendorStatus = 'active' | 'suspended' | 'pending'

const classificationOptions: { value: VendorClassification | ''; label: string }[] = [
  { value: '', label: 'جميع التصنيفات' },
  { value: 'توريدات', label: 'توريدات' },
  { value: 'خدمات تقنية', label: 'خدمات تقنية' },
  { value: 'استشارات', label: 'استشارات' },
  { value: 'مقاولات', label: 'مقاولات' },
  { value: 'خدمات عامة', label: 'خدمات عامة' },
]

const regionOptions: { value: VendorRegion | ''; label: string }[] = [
  { value: '', label: 'جميع المناطق' },
  { value: 'الرياض', label: 'الرياض' },
  { value: 'جدة', label: 'جدة' },
  { value: 'الدمام', label: 'الدمام' },
  { value: 'مكة المكرمة', label: 'مكة المكرمة' },
  { value: 'المدينة المنورة', label: 'المدينة المنورة' },
  { value: 'الخبر', label: 'الخبر' },
]

const statusOptions: { value: VendorStatus | ''; label: string }[] = [
  { value: '', label: 'جميع الحالات' },
  { value: 'active', label: 'نشط' },
  { value: 'suspended', label: 'معلّق' },
  { value: 'pending', label: 'قيد المراجعة' },
]

const ratingOptions = [
  { value: '', label: 'جميع التقييمات' },
  { value: '4', label: '4+ نجوم' },
  { value: '3', label: '3+ نجوم' },
  { value: '2', label: '2+ نجوم' },
]

function Stars({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const hasHalf = rating - full >= 0.5
  return (
    <span className="inline-flex items-center gap-0.5 text-sm">
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= full ? 'text-yellow-400' : s === full + 1 && hasHalf ? 'text-yellow-300' : 'text-gray-300'}>
          ★
        </span>
      ))}
      <span className="mr-1 text-xs text-gray-500">({rating})</span>
    </span>
  )
}

function StatusBadge({ status }: { status: VendorStatus }) {
  const config: Record<VendorStatus, { label: string; classes: string }> = {
    active: { label: 'نشط', classes: 'bg-green-100 text-green-700 border-green-200' },
    suspended: { label: 'معلّق', classes: 'bg-red-100 text-red-700 border-red-200' },
    pending: { label: 'قيد المراجعة', classes: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${c.classes}`}>
      {c.label}
    </span>
  )
}

function VendorsListPage() {
  const [search, setSearch] = useState('')
  const [classFilter, setClassFilter] = useState<VendorClassification | ''>('')
  const [regionFilter, setRegionFilter] = useState<VendorRegion | ''>('')
  const [ratingFilter, setRatingFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState<VendorStatus | ''>('')
  const [page, setPage] = useState(1)

  const filtered = useMemo(() => {
    let result = [...procurementVendors]
    if (search) {
      const q = search.toLowerCase()
      result = result.filter(
        (v) =>
          v.name.toLowerCase().includes(q) ||
          v.crNumber.includes(q),
      )
    }
    if (classFilter) result = result.filter((v) => v.classification === classFilter)
    if (regionFilter) result = result.filter((v) => v.region === regionFilter)
    if (ratingFilter) result = result.filter((v) => v.rating >= Number(ratingFilter))
    if (statusFilter) result = result.filter((v) => v.status === statusFilter)
    return result
  }, [search, classFilter, regionFilter, ratingFilter, statusFilter])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const safePage = Math.min(page, totalPages)
  const paged = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE)

  return (
    <AppLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">الموردون</h1>
            <p className="mt-1 text-sm text-gray-500">
              {filtered.length} مورد مسجّل
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors"
          >
            <span className="text-lg">+</span>
            إضافة مورد
          </button>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
            <input
              type="text"
              placeholder="بحث بالاسم أو السجل التجاري..."
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1) }}
              className="input-field lg:col-span-2"
            />
            <select
              value={classFilter}
              onChange={(e) => { setClassFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {classificationOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={regionFilter}
              onChange={(e) => { setRegionFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {regionOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={ratingFilter}
              onChange={(e) => { setRatingFilter(e.target.value); setPage(1) }}
              className="input-field"
            >
              {ratingOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value as any); setPage(1) }}
              className="input-field"
            >
              {statusOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          {(search || classFilter || regionFilter || ratingFilter || statusFilter) && (
            <div className="mt-3">
              <button
                type="button"
                onClick={() => { setSearch(''); setClassFilter(''); setRegionFilter(''); setRatingFilter(''); setStatusFilter(''); setPage(1) }}
                className="rounded-lg border border-gray-300 px-3 py-1.5 text-xs text-gray-600 hover:bg-gray-50 transition-colors"
              >
                مسح الفلاتر
              </button>
            </div>
          )}
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الاسم</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">السجل التجاري</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">التصنيف</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">المنطقة</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">التقييم</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">عدد العقود</th>
                  <th className="px-4 py-3 text-right font-medium text-gray-500">الحالة</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paged.map((vendor) => (
                  <tr key={vendor.id} className="hover:bg-gray-50 transition-colors cursor-pointer">
                    <td className="px-4 py-3">
                      <Link
                        to="/procurement/vendors/$id"
                        params={{ id: vendor.id }}
                        className="font-medium text-gray-900 hover:text-emerald-700 transition-colors"
                      >
                        {vendor.name}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600 font-mono text-xs">{vendor.crNumber}</td>
                    <td className="px-4 py-3">
                      <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-bold text-gray-600">
                        {vendor.classification}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{vendor.region}</td>
                    <td className="px-4 py-3">
                      <Stars rating={vendor.rating} />
                    </td>
                    <td className="px-4 py-3 text-center font-medium text-gray-900">{vendor.contractsCount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={vendor.status} />
                    </td>
                  </tr>
                ))}
                {paged.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-4 py-12 text-center text-gray-400">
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
