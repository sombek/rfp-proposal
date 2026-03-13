import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementVendors, procurementContracts } from '~/lib/procurement-data'
import type { ContractStatus } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/vendors/$id')({
  component: VendorDetailPage,
})

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

type VendorStatus = 'active' | 'suspended' | 'pending'

function StatusBadge({ status, large }: { status: VendorStatus; large?: boolean }) {
  const config: Record<VendorStatus, { label: string; classes: string }> = {
    active: { label: 'نشط', classes: 'bg-green-100 text-green-700 border-green-200' },
    suspended: { label: 'معلّق', classes: 'bg-red-100 text-red-700 border-red-200' },
    pending: { label: 'قيد المراجعة', classes: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border font-bold ${c.classes} ${large ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-[11px]'}`}>
      {c.label}
    </span>
  )
}

function Stars({ rating, size = 'md' }: { rating: number; size?: 'md' | 'lg' }) {
  const full = Math.floor(rating)
  const hasHalf = rating - full >= 0.5
  const textSize = size === 'lg' ? 'text-2xl' : 'text-sm'
  return (
    <span className={`inline-flex items-center gap-0.5 ${textSize}`}>
      {[1, 2, 3, 4, 5].map((s) => (
        <span key={s} className={s <= full ? 'text-yellow-400' : s === full + 1 && hasHalf ? 'text-yellow-300' : 'text-gray-300'}>
          ★
        </span>
      ))}
    </span>
  )
}

function ContractStatusBadge({ status }: { status: ContractStatus }) {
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

type Tab = 'info' | 'documents' | 'contracts' | 'evaluation' | 'local-content'

interface VendorDocument {
  id: string
  name: string
  type: string
  expiryDate: string
  status: 'ساري' | 'منتهي' | 'ينتهي قريباً'
}

interface PastEvaluation {
  id: string
  date: string
  evaluator: string
  delivery: number
  quality: number
  responsiveness: number
  pricing: number
  overall: number
  notes: string
}

const mockDocuments: VendorDocument[] = [
  { id: 'vd-1', name: 'السجل التجاري', type: 'وثيقة رسمية', expiryDate: '2025-06-15', status: 'ساري' },
  { id: 'vd-2', name: 'شهادة ISO 9001', type: 'شهادة جودة', expiryDate: '2025-01-20', status: 'ساري' },
  { id: 'vd-3', name: 'شهادة ISO 27001', type: 'شهادة أمن معلومات', expiryDate: '2024-08-10', status: 'ينتهي قريباً' },
  { id: 'vd-4', name: 'ترخيص هيئة الاتصالات', type: 'ترخيص', expiryDate: '2024-12-31', status: 'ساري' },
  { id: 'vd-5', name: 'شهادة الزكاة والدخل', type: 'وثيقة مالية', expiryDate: '2024-03-31', status: 'منتهي' },
  { id: 'vd-6', name: 'شهادة التأمينات الاجتماعية', type: 'وثيقة حكومية', expiryDate: '2025-03-15', status: 'ساري' },
  { id: 'vd-7', name: 'شهادة السعودة', type: 'وثيقة حكومية', expiryDate: '2025-02-28', status: 'ساري' },
]

const mockEvaluations: PastEvaluation[] = [
  { id: 'ev-1', date: '2024-01-15', evaluator: 'سارة القحطاني', delivery: 4, quality: 5, responsiveness: 4, pricing: 3, overall: 4, notes: 'أداء ممتاز في التسليم مع بعض الملاحظات على التسعير' },
  { id: 'ev-2', date: '2023-07-20', evaluator: 'أحمد الغامدي', delivery: 3, quality: 4, responsiveness: 3, pricing: 4, overall: 3.5, notes: 'تأخر بسيط في بعض المراحل ولكن الجودة جيدة' },
  { id: 'ev-3', date: '2023-01-10', evaluator: 'خالد الدوسري', delivery: 5, quality: 4, responsiveness: 5, pricing: 4, overall: 4.5, notes: 'تعاون مثالي والتزام تام بالجدول الزمني' },
]

const localContentMetrics = [
  { label: 'توطين الوظائف', value: 45, target: 60, color: 'bg-emerald-500' },
  { label: 'المشتريات المحلية', value: 62, target: 70, color: 'bg-blue-500' },
  { label: 'التدريب والتطوير', value: 38, target: 50, color: 'bg-orange-500' },
  { label: 'نقل المعرفة', value: 55, target: 65, color: 'bg-purple-500' },
  { label: 'المحتوى التقني المحلي', value: 30, target: 40, color: 'bg-cyan-500' },
]

function VendorDetailPage() {
  const { id } = Route.useParams()
  const vendor = procurementVendors.find((v) => v.id === id)
  const [activeTab, setActiveTab] = useState<Tab>('info')

  if (!vendor) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24">
          <span className="text-6xl mb-4">🏢</span>
          <h2 className="text-xl font-bold text-gray-900">المورد غير موجود</h2>
          <Link to="/procurement/vendors" className="mt-4 text-sm text-emerald-600 hover:text-emerald-700">
            العودة لقائمة الموردين
          </Link>
        </div>
      </AppLayout>
    )
  }

  const vendorContracts = procurementContracts.filter((c) => c.vendorId === vendor.id)
  const firstLetter = vendor.name.charAt(0)

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'info', label: 'معلومات' },
    { key: 'documents', label: 'الوثائق', count: mockDocuments.length },
    { key: 'contracts', label: 'العقود', count: vendorContracts.length },
    { key: 'evaluation', label: 'التقييم' },
    { key: 'local-content', label: 'المحتوى المحلي' },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/vendors" className="hover:text-emerald-600 transition-colors">الموردون</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">{vendor.name}</span>
        </nav>

        <div className="flex items-start gap-5">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-2xl font-bold text-emerald-700">
            {firstLetter}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold text-gray-900">{vendor.name}</h1>
              <StatusBadge status={vendor.status} large />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{vendor.classification}</span>
              <span>·</span>
              <span>{vendor.region}</span>
              <span>·</span>
              <Stars rating={vendor.rating} />
              <span className="text-xs text-gray-400">({vendor.rating})</span>
            </div>
          </div>
        </div>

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

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {activeTab === 'info' && <InfoTab vendor={vendor} />}
          {activeTab === 'documents' && <DocumentsTab />}
          {activeTab === 'contracts' && <ContractsTab contracts={vendorContracts} />}
          {activeTab === 'evaluation' && <EvaluationTab vendor={vendor} />}
          {activeTab === 'local-content' && <LocalContentTab />}
        </div>
      </div>
    </AppLayout>
  )
}

function InfoTab({ vendor }: { vendor: typeof procurementVendors[number] }) {
  return (
    <div className="p-6">
      <h3 className="mb-4 text-sm font-bold text-gray-700">البيانات الأساسية</h3>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <InfoField label="اسم الشركة" value={vendor.name} />
        <InfoField label="السجل التجاري" value={vendor.crNumber} />
        <InfoField label="التصنيف" value={vendor.classification} />
        <InfoField label="المنطقة" value={vendor.region} />
        <InfoField label="شخص التواصل" value={vendor.contactPerson} />
        <InfoField label="الهاتف" value={vendor.phone} />
        <InfoField label="البريد الإلكتروني" value={vendor.email} />
        <InfoField label="تاريخ التسجيل" value={new Date(vendor.registrationDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
        <InfoField label="عدد العقود" value={vendor.contractsCount.toString()} />
        <InfoField label="إجمالي قيمة العقود" value={formatCurrency(vendor.totalContractsValue)} />
      </div>
    </div>
  )
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  )
}

function DocumentsTab() {
  return (
    <div className="divide-y divide-gray-100">
      {mockDocuments.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-center gap-4">
            <span className="text-2xl">📄</span>
            <div>
              <p className="text-sm font-medium text-gray-900">{doc.name}</p>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-xs text-gray-400">{doc.type}</span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">
                  ينتهي: {new Date(doc.expiryDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
              doc.status === 'ساري'
                ? 'bg-green-100 text-green-700 border-green-200'
                : doc.status === 'ينتهي قريباً'
                  ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
                  : 'bg-red-100 text-red-700 border-red-200'
            }`}>
              {doc.status}
            </span>
            {doc.status === 'منتهي' && (
              <span className="text-xs text-red-600 font-medium">يتطلب تحديث</span>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

function ContractsTab({ contracts }: { contracts: typeof procurementContracts }) {
  if (contracts.length === 0) {
    return (
      <div className="py-16 text-center text-gray-400">
        <span className="text-4xl mb-3 block">📝</span>
        لا توجد عقود مع هذا المورد
      </div>
    )
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-right font-medium text-gray-500">رقم العقد</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">العنوان</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">النوع</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">القيمة</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الفترة</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الحالة</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {contracts.map((c) => (
            <tr key={c.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-6 py-3">
                <Link
                  to="/procurement/contracts/$id"
                  params={{ id: c.id }}
                  className="font-medium text-emerald-700 hover:text-emerald-800"
                >
                  {c.referenceNumber}
                </Link>
              </td>
              <td className="px-6 py-3 text-gray-900">{c.title}</td>
              <td className="px-6 py-3">
                <span className="inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-2.5 py-0.5 text-[11px] font-bold text-gray-600">
                  {c.type}
                </span>
              </td>
              <td className="px-6 py-3 font-medium text-gray-900 whitespace-nowrap">{formatCurrency(c.totalValue)}</td>
              <td className="px-6 py-3 text-gray-600 whitespace-nowrap text-xs">
                {new Date(c.startDate).toLocaleDateString('ar-SA', { month: 'short', year: 'numeric' })} — {new Date(c.endDate).toLocaleDateString('ar-SA', { month: 'short', year: 'numeric' })}
              </td>
              <td className="px-6 py-3">
                <ContractStatusBadge status={c.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function EvaluationTab({ vendor }: { vendor: typeof procurementVendors[number] }) {
  const [sliders, setSliders] = useState({ delivery: 3, quality: 3, responsiveness: 3, pricing: 3 })

  const avgSlider = ((sliders.delivery + sliders.quality + sliders.responsiveness + sliders.pricing) / 4).toFixed(1)

  const criteriaLabels: { key: keyof typeof sliders; label: string }[] = [
    { key: 'delivery', label: 'الالتزام بالتسليم' },
    { key: 'quality', label: 'جودة المخرجات' },
    { key: 'responsiveness', label: 'سرعة الاستجابة' },
    { key: 'pricing', label: 'تنافسية التسعير' },
  ]

  return (
    <div className="p-6 space-y-8">
      <div>
        <h3 className="mb-4 text-sm font-bold text-gray-700">التقييمات السابقة</h3>
        <div className="space-y-4">
          {mockEvaluations.map((ev) => (
            <div key={ev.id} className="rounded-lg border border-gray-200 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-3">
                  <Stars rating={ev.overall} />
                  <span className="text-sm font-bold text-gray-900">{ev.overall}</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-gray-400">
                  <span>{ev.evaluator}</span>
                  <span>·</span>
                  <span>{new Date(ev.date).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}</span>
                </div>
              </div>
              <div className="grid gap-2 sm:grid-cols-4 mb-3">
                <MiniScore label="التسليم" value={ev.delivery} />
                <MiniScore label="الجودة" value={ev.quality} />
                <MiniScore label="الاستجابة" value={ev.responsiveness} />
                <MiniScore label="التسعير" value={ev.pricing} />
              </div>
              <p className="text-xs text-gray-600 leading-relaxed">{ev.notes}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="mb-4 text-sm font-bold text-gray-700">تقييم جديد</h3>
        <div className="rounded-lg border border-gray-200 bg-gray-50 p-5 space-y-5">
          {criteriaLabels.map(({ key, label }) => (
            <div key={key}>
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-gray-700">{label}</span>
                <span className="text-sm font-bold text-gray-900">{sliders[key]} / 5</span>
              </div>
              <input
                type="range"
                min={1}
                max={5}
                step={1}
                value={sliders[key]}
                onChange={(e) => setSliders((s) => ({ ...s, [key]: Number(e.target.value) }))}
                className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-emerald-600"
              />
              <div className="flex justify-between text-[10px] text-gray-400 mt-1">
                <span>ضعيف</span>
                <span>مقبول</span>
                <span>جيد</span>
                <span>جيد جداً</span>
                <span>ممتاز</span>
              </div>
            </div>
          ))}

          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center gap-3">
              <span className="text-sm font-medium text-gray-700">التقييم الإجمالي:</span>
              <Stars rating={Number(avgSlider)} size="lg" />
              <span className="text-lg font-bold text-gray-900">{avgSlider}</span>
            </div>
            <button
              type="button"
              className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
            >
              حفظ التقييم
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function MiniScore({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs text-gray-500">{label}:</span>
      <span className="text-xs font-bold text-gray-900">{value}/5</span>
    </div>
  )
}

function LocalContentTab() {
  return (
    <div className="p-6 space-y-6">
      <h3 className="text-sm font-bold text-gray-700">مؤشرات المحتوى المحلي</h3>

      <div className="space-y-5">
        {localContentMetrics.map((metric) => (
          <div key={metric.label} className="rounded-lg border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-700">{metric.label}</span>
              <div className="flex items-center gap-3">
                <span className="text-sm font-bold text-gray-900">{metric.value}%</span>
                <span className="text-xs text-gray-400">المستهدف: {metric.target}%</span>
              </div>
            </div>
            <div className="relative h-3 w-full rounded-full bg-gray-200 overflow-hidden">
              <div
                className={`absolute top-0 right-0 h-full rounded-full ${metric.color} transition-all`}
                style={{ width: `${metric.value}%` }}
              />
              <div
                className="absolute top-0 h-full w-0.5 bg-gray-500"
                style={{ right: `${metric.target}%` }}
                title={`المستهدف: ${metric.target}%`}
              />
            </div>
            <div className="mt-1 flex justify-between text-[10px]">
              <span className={metric.value >= metric.target ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                {metric.value >= metric.target ? 'تحقق المستهدف' : `أقل من المستهدف بـ ${metric.target - metric.value}%`}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-bold text-gray-700">النسبة الإجمالية للمحتوى المحلي</span>
          <span className="text-xl font-bold text-emerald-700">
            {Math.round(localContentMetrics.reduce((s, m) => s + m.value, 0) / localContentMetrics.length)}%
          </span>
        </div>
      </div>
    </div>
  )
}
