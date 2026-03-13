import { createFileRoute } from '@tanstack/react-router'
import { useState, useMemo } from 'react'
import { AppLayout } from '~/components/AppLayout'
import {
  purchaseRequests,
  procurementContracts,
  procurementVendors,
  procurementApprovals,
} from '~/lib/procurement-data'

export const Route = createFileRoute('/procurement/reports')({
  component: ReportsPage,
})

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function daysUntil(dateStr: string) {
  return Math.ceil(
    (new Date(dateStr).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  )
}

function daysAgo(dateStr: string) {
  return Math.floor(
    (Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24),
  )
}

const departmentColors: Record<string, { bg: string; text: string }> = {
  'تقنية المعلومات': { bg: 'bg-blue-500', text: 'text-blue-700' },
  'الموارد البشرية': { bg: 'bg-purple-500', text: 'text-purple-700' },
  التشغيل: { bg: 'bg-amber-500', text: 'text-amber-700' },
  المالية: { bg: 'bg-emerald-500', text: 'text-emerald-700' },
}

const methodColors: Record<string, string> = {
  'منافسة عامة': 'bg-blue-500',
  'منافسة محدودة': 'bg-emerald-500',
  'شراء مباشر': 'bg-amber-500',
}

const contractStatusConfig: Record<
  string,
  { color: string; label: string }
> = {
  active: { color: 'bg-emerald-500', label: 'ساري' },
  expired: { color: 'bg-gray-400', label: 'منتهي' },
  negotiation: { color: 'bg-yellow-500', label: 'تفاوض' },
  expiring_soon: { color: 'bg-red-500', label: 'ينتهي قريباً' },
}

const cycleData = [
  { month: 'يناير', request: 5, approval: 8, rfx: 12, contracting: 7 },
  { month: 'فبراير', request: 4, approval: 6, rfx: 10, contracting: 9 },
  { month: 'مارس', request: 3, approval: 5, rfx: 11, contracting: 8 },
  { month: 'أبريل', request: 6, approval: 7, rfx: 9, contracting: 6 },
  { month: 'مايو', request: 4, approval: 4, rfx: 8, contracting: 10 },
  { month: 'يونيو', request: 3, approval: 5, rfx: 7, contracting: 11 },
]

function ReportsPage() {
  const [period, setPeriod] = useState('quarter')

  const spendByDept = useMemo(() => {
    const map: Record<string, number> = {}
    for (const pr of purchaseRequests) {
      map[pr.department] = (map[pr.department] || 0) + pr.estimatedValue
    }
    const entries = Object.entries(map).sort((a, b) => b[1] - a[1])
    const total = entries.reduce((s, [, v]) => s + v, 0)
    return { entries, total }
  }, [])

  const methodCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const pr of purchaseRequests) {
      map[pr.procurementMethod] = (map[pr.procurementMethod] || 0) + 1
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1])
  }, [])

  const maxMethodCount = Math.max(...methodCounts.map(([, c]) => c))

  const topVendors = useMemo(() => {
    return [...procurementVendors]
      .sort((a, b) => b.totalContractsValue - a.totalContractsValue)
      .slice(0, 10)
  }, [])

  const maxVendorValue = topVendors[0]?.totalContractsValue ?? 1

  const contractStatusCounts = useMemo(() => {
    const map: Record<string, number> = {}
    for (const c of procurementContracts) {
      const days = daysUntil(c.endDate)
      const key =
        c.status === 'active' && days <= 30 && days > 0
          ? 'expiring_soon'
          : c.status
      map[key] = (map[key] || 0) + 1
    }
    return map
  }, [])

  const contractTotal = Object.values(contractStatusCounts).reduce(
    (s, v) => s + v,
    0,
  )

  const pendingApprovals = useMemo(() => {
    return procurementApprovals
      .filter((a) => a.status === 'pending')
      .sort(
        (a, b) =>
          new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
      )
      .slice(0, 10)
  }, [])

  const expiringContracts = useMemo(() => {
    return [...procurementContracts]
      .filter((c) => c.status !== 'expired')
      .sort(
        (a, b) =>
          new Date(a.endDate).getTime() - new Date(b.endDate).getTime(),
      )
      .slice(0, 5)
  }, [])

  const lowRatedVendors = useMemo(() => {
    return [...procurementVendors]
      .sort((a, b) => a.rating - b.rating)
      .slice(0, 5)
  }, [])

  return (
    <AppLayout>
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">التقارير</h1>
            <p className="mt-1 text-sm text-gray-500">
              تحليلات وإحصائيات شاملة لعمليات المشتريات
            </p>
          </div>
          <div className="flex items-center gap-3">
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value)}
              className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 shadow-sm focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            >
              <option value="month">هذا الشهر</option>
              <option value="quarter">هذا الربع</option>
              <option value="year">هذه السنة</option>
              <option value="custom">مخصص</option>
            </select>
            <button className="flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 transition-colors">
              <svg
                className="h-4 w-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              تصدير الكل
            </button>
          </div>
        </div>

        {/* Row 1 — 3 Charts */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 1. Spending by Department */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              الإنفاق حسب القسم
            </h3>
            <div className="space-y-3">
              {spendByDept.entries.map(([dept, value]) => {
                const pct = ((value / spendByDept.total) * 100).toFixed(1)
                const colors = departmentColors[dept] || {
                  bg: 'bg-gray-500',
                  text: 'text-gray-700',
                }
                return (
                  <div key={dept}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className={`font-semibold ${colors.text}`}>
                        {dept}
                      </span>
                      <span className="text-gray-500">
                        {pct}% — {formatCurrency(value)}
                      </span>
                    </div>
                    <div className="h-3 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className={`h-full rounded-full ${colors.bg} transition-all duration-700`}
                        style={{
                          width: `${(value / spendByDept.total) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 border-t border-gray-100 pt-3">
              <div className="flex items-center justify-between text-xs font-bold text-gray-900">
                <span>الإجمالي</span>
                <span className="text-emerald-700">
                  {formatCurrency(spendByDept.total)}
                </span>
              </div>
            </div>
          </div>

          {/* 2. Procurement Method Distribution */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              توزيع أساليب التعاقد
            </h3>
            <div className="flex items-end justify-center gap-6 pt-2">
              {methodCounts.map(([method, count]) => {
                const heightPct = (count / maxMethodCount) * 100
                const color = methodColors[method] || 'bg-gray-400'
                return (
                  <div
                    key={method}
                    className="flex flex-col items-center gap-2"
                  >
                    <span className="text-sm font-bold text-gray-900">
                      {count}
                    </span>
                    <div className="relative h-36 w-14">
                      <div className="absolute inset-x-0 bottom-0 rounded-t-lg bg-gray-100 h-full" />
                      <div
                        className={`absolute inset-x-0 bottom-0 rounded-t-lg ${color} transition-all duration-700`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-medium text-gray-600 text-center leading-tight max-w-[70px]">
                      {method}
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 flex items-center justify-center gap-4 border-t border-gray-100 pt-3">
              {methodCounts.map(([method]) => {
                const color = methodColors[method] || 'bg-gray-400'
                return (
                  <div key={method} className="flex items-center gap-1.5">
                    <div className={`h-2.5 w-2.5 rounded-full ${color}`} />
                    <span className="text-[10px] text-gray-500">{method}</span>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 3. Procurement Cycle Performance */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              أداء دورة المشتريات
            </h3>
            <div className="overflow-hidden rounded-lg border border-gray-100">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50">
                    <th className="px-3 py-2 text-right font-semibold text-gray-600">
                      الشهر
                    </th>
                    <th className="px-2 py-2 text-center font-semibold text-gray-600">
                      طلب
                    </th>
                    <th className="px-2 py-2 text-center font-semibold text-gray-600">
                      موافقة
                    </th>
                    <th className="px-2 py-2 text-center font-semibold text-gray-600">
                      RFx
                    </th>
                    <th className="px-2 py-2 text-center font-semibold text-gray-600">
                      تعاقد
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {cycleData.map((row, i) => {
                    const prev = i > 0 ? cycleData[i - 1] : null
                    const trend = (curr: number, prevVal?: number) => {
                      if (!prevVal) return ''
                      if (curr < prevVal)
                        return (
                          <span className="text-emerald-600 mr-0.5">↓</span>
                        )
                      if (curr > prevVal)
                        return <span className="text-red-500 mr-0.5">↑</span>
                      return <span className="text-gray-400 mr-0.5">—</span>
                    }
                    return (
                      <tr
                        key={row.month}
                        className="border-t border-gray-50 hover:bg-gray-50"
                      >
                        <td className="px-3 py-2 font-medium text-gray-900">
                          {row.month}
                        </td>
                        <td className="px-2 py-2 text-center text-gray-700">
                          {trend(row.request, prev?.request)}
                          {row.request} يوم
                        </td>
                        <td className="px-2 py-2 text-center text-gray-700">
                          {trend(row.approval, prev?.approval)}
                          {row.approval} يوم
                        </td>
                        <td className="px-2 py-2 text-center text-gray-700">
                          {trend(row.rfx, prev?.rfx)}
                          {row.rfx} يوم
                        </td>
                        <td className="px-2 py-2 text-center text-gray-700">
                          {trend(row.contracting, prev?.contracting)}
                          {row.contracting} يوم
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Row 2 — 3 Charts */}
        <div className="mb-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 4. Top 10 Vendors */}
          <div className="rounded-xl border border-gray-200 bg-white p-5 lg:col-span-1">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              أكبر 10 موردين بالقيمة
            </h3>
            <div className="space-y-2.5">
              {topVendors.map((vendor, i) => {
                const widthPct =
                  (vendor.totalContractsValue / maxVendorValue) * 100
                return (
                  <div key={vendor.id}>
                    <div className="mb-1 flex items-center justify-between">
                      <span className="text-[11px] font-medium text-gray-700 truncate max-w-[55%]">
                        <span className="text-gray-400 ml-1">{i + 1}.</span>
                        {vendor.name}
                      </span>
                      <span className="text-[11px] text-gray-500 shrink-0">
                        {formatCurrency(vendor.totalContractsValue)}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-all duration-500"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 5. Contract Status */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              حالة العقود
            </h3>
            <div className="mb-4 flex h-8 w-full overflow-hidden rounded-full">
              {Object.entries(contractStatusCounts).map(([status, count]) => {
                const cfg = contractStatusConfig[status]
                if (!cfg) return null
                const widthPct = (count / contractTotal) * 100
                return (
                  <div
                    key={status}
                    className={`${cfg.color} flex items-center justify-center text-[10px] font-bold text-white transition-all duration-500`}
                    style={{ width: `${widthPct}%` }}
                    title={`${cfg.label}: ${count}`}
                  >
                    {count}
                  </div>
                )
              })}
            </div>
            <div className="space-y-2">
              {Object.entries(contractStatusCounts).map(([status, count]) => {
                const cfg = contractStatusConfig[status]
                if (!cfg) return null
                return (
                  <div
                    key={status}
                    className="flex items-center justify-between"
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={`h-3 w-3 rounded-full ${cfg.color}`}
                      />
                      <span className="text-xs text-gray-700">
                        {cfg.label}
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-gray-900">
                      {count} عقود
                    </span>
                  </div>
                )
              })}
            </div>
            <div className="mt-4 border-t border-gray-100 pt-3 text-center">
              <span className="text-xs text-gray-500">إجمالي العقود: </span>
              <span className="text-sm font-bold text-gray-900">
                {contractTotal}
              </span>
            </div>
          </div>

          {/* 6. Local Content Gauge */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 text-sm font-bold text-gray-900">
              نسبة المحتوى المحلي
            </h3>
            <div className="flex flex-col items-center py-2">
              {/* CSS Gauge */}
              <div className="relative h-32 w-56 overflow-hidden">
                {/* Background arc */}
                <div
                  className="absolute inset-0 rounded-t-full border-[16px] border-gray-100"
                  style={{ borderBottom: 'none' }}
                />
                {/* Filled arc using conic-gradient */}
                <div
                  className="absolute inset-0 rounded-t-full border-[16px] border-transparent"
                  style={{
                    borderTopColor: '#059669',
                    borderRightColor: '#059669',
                    borderLeftColor:
                      68 > 50 ? '#059669' : 'transparent',
                    borderBottom: 'none',
                    transform: `rotate(${(68 / 100) * 180 - 180}deg)`,
                    transformOrigin: 'bottom center',
                  }}
                />
                {/* Center text */}
                <div className="absolute bottom-0 left-1/2 -translate-x-1/2 text-center">
                  <p className="text-3xl font-bold text-emerald-700">68%</p>
                  <p className="text-[10px] text-gray-500">فعلي</p>
                </div>
              </div>

              {/* Progress bar fallback */}
              <div className="mt-4 w-full">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="text-gray-500">فعلي</span>
                  <span className="font-bold text-emerald-700">68%</span>
                </div>
                <div className="relative h-4 w-full overflow-hidden rounded-full bg-gray-100">
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-700"
                    style={{ width: '68%' }}
                  />
                  {/* Target marker */}
                  <div
                    className="absolute top-0 h-full w-0.5 bg-red-500"
                    style={{ right: '25%' }}
                    title="المستهدف 75%"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-gray-500">مستهدف</span>
                  <span className="font-bold text-red-600">75%</span>
                </div>
              </div>

              <div className="mt-3 rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-center">
                <p className="text-[11px] text-amber-800">
                  الفجوة: <span className="font-bold">7%</span> — يجب زيادة
                  المحتوى المحلي بـ{' '}
                  <span className="font-bold">7 نقاط مئوية</span>
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Row 3 — 3 Tables */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* 7. Pending Approvals */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 flex items-center justify-between text-sm font-bold text-gray-900">
              <span>الموافقات المعلّقة</span>
              <span className="rounded-full bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700">
                {pendingApprovals.length}
              </span>
            </h3>
            <div className="space-y-2">
              {pendingApprovals.map((a) => {
                const age = daysAgo(a.createdAt)
                return (
                  <div
                    key={a.id}
                    className={`rounded-lg border p-3 ${age > 5 ? 'border-red-200 bg-red-50' : age >= 3 ? 'border-yellow-200 bg-yellow-50' : 'border-gray-100 bg-gray-50'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-gray-900 leading-relaxed line-clamp-2">
                        {a.entityTitle}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${age > 5 ? 'bg-red-200 text-red-800' : age >= 3 ? 'bg-yellow-200 text-yellow-800' : 'bg-gray-200 text-gray-700'}`}
                      >
                        {age} يوم
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-3 text-[10px] text-gray-500">
                      <span>{a.entityRef}</span>
                      <span>{formatCurrency(a.amount)}</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 8. Expiring Contracts */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 flex items-center justify-between text-sm font-bold text-gray-900">
              <span>عقود تنتهي قريباً</span>
              <span className="text-[11px] font-normal text-gray-400">
                أقرب 5
              </span>
            </h3>
            <div className="space-y-2">
              {expiringContracts.map((c) => {
                const days = daysUntil(c.endDate)
                const urgent = days <= 30
                const soon = days <= 90
                return (
                  <div
                    key={c.id}
                    className={`rounded-lg border p-3 ${urgent ? 'border-red-200 bg-red-50' : soon ? 'border-amber-200 bg-amber-50' : 'border-gray-100 bg-gray-50'}`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                          {c.vendorName}
                        </p>
                        <p className="mt-0.5 text-[10px] text-gray-500 truncate">
                          {c.title}
                        </p>
                      </div>
                      <div className="shrink-0 text-left">
                        <p
                          className={`text-sm font-bold ${urgent ? 'text-red-700' : soon ? 'text-amber-700' : 'text-gray-700'}`}
                        >
                          {days > 0 ? `${days} يوم` : 'انتهى'}
                        </p>
                        <p className="text-[10px] text-gray-400">
                          {new Date(c.endDate).toLocaleDateString('ar-SA')}
                        </p>
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200">
                        <div
                          className={`h-full rounded-full transition-all ${urgent ? 'bg-red-500' : soon ? 'bg-amber-500' : 'bg-emerald-500'}`}
                          style={{
                            width: `${c.completionPercentage}%`,
                          }}
                        />
                      </div>
                      <div className="mt-1 flex justify-between text-[10px] text-gray-400">
                        <span>الإنجاز {c.completionPercentage}%</span>
                        <span>{formatCurrency(c.totalValue)}</span>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* 9. Low-Rated Vendors */}
          <div className="rounded-xl border border-gray-200 bg-white p-5">
            <h3 className="mb-4 flex items-center justify-between text-sm font-bold text-gray-900">
              <span>موردون بأداء منخفض</span>
              <span className="text-[11px] font-normal text-gray-400">
                أدنى 5
              </span>
            </h3>
            <div className="space-y-2">
              {lowRatedVendors.map((v) => {
                const ratingColor =
                  v.rating < 3.5
                    ? 'text-red-700 bg-red-100'
                    : v.rating < 4
                      ? 'text-amber-700 bg-amber-100'
                      : 'text-gray-700 bg-gray-100'
                return (
                  <div
                    key={v.id}
                    className="rounded-lg border border-gray-100 bg-gray-50 p-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-gray-900 truncate">
                          {v.name}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-[10px] text-gray-500">
                          <span>{v.classification}</span>
                          <span>•</span>
                          <span>{v.region}</span>
                        </div>
                      </div>
                      <div className="shrink-0 text-center">
                        <span
                          className={`inline-block rounded-lg px-2.5 py-1 text-sm font-bold ${ratingColor}`}
                        >
                          {v.rating.toFixed(1)}
                        </span>
                        <div className="mt-1 flex gap-0.5 justify-center">
                          {[1, 2, 3, 4, 5].map((star) => (
                            <span
                              key={star}
                              className={`text-[10px] ${star <= Math.round(v.rating) ? 'text-amber-400' : 'text-gray-300'}`}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 flex items-center gap-3 text-[10px] text-gray-400">
                      <span>{v.contractsCount} عقود</span>
                      <span>
                        {formatCurrency(v.totalContractsValue)}
                      </span>
                      <span
                        className={`mr-auto rounded-full px-1.5 py-0.5 text-[9px] font-semibold ${v.status === 'active' ? 'bg-emerald-100 text-emerald-700' : v.status === 'suspended' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'}`}
                      >
                        {v.status === 'active'
                          ? 'نشط'
                          : v.status === 'suspended'
                            ? 'موقوف'
                            : 'قيد المراجعة'}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
