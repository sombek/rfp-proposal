import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementContracts, procurementRFxList, purchaseRequests } from '~/lib/procurement-data'
import type { ContractStatus } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/contracts/$id')({
  component: ContractDetailPage,
})

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

function daysUntil(dateStr: string): string {
  const now = new Date()
  const end = new Date(dateStr)
  const diff = end.getTime() - now.getTime()
  if (diff <= 0) return 'منتهي'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  if (days > 30) return `${days} يوم`
  return `${days} يوم`
}

function StatusBadge({ status, large }: { status: ContractStatus; large?: boolean }) {
  const config: Record<ContractStatus, { label: string; classes: string }> = {
    active: { label: 'نشط', classes: 'bg-green-100 text-green-700 border-green-200' },
    expired: { label: 'منتهي', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    negotiation: { label: 'قيد التفاوض', classes: 'bg-yellow-100 text-yellow-700 border-yellow-200' },
  }
  const c = config[status]
  return (
    <span className={`inline-flex items-center rounded-full border font-bold ${c.classes} ${large ? 'px-4 py-1.5 text-sm' : 'px-2.5 py-0.5 text-[11px]'}`}>
      {c.label}
    </span>
  )
}

type Tab = 'info' | 'payments' | 'performance' | 'amendments' | 'documents'

interface PaymentMilestone {
  id: string
  label: string
  amount: number
  dueDate: string
  status: 'مدفوعة' | 'مستحقة' | 'متأخرة'
}

interface Amendment {
  id: string
  number: string
  description: string
  valueChange: number
  date: string
  status: string
}

interface ContractDocument {
  id: string
  name: string
  type: string
  size: string
  date: string
}

function getMockPayments(totalValue: number): PaymentMilestone[] {
  const chunk = Math.round(totalValue / 5)
  return [
    { id: 'pm-1', label: 'الدفعة المقدمة (20%)', amount: chunk, dueDate: '2024-02-15', status: 'مدفوعة' },
    { id: 'pm-2', label: 'إنجاز المرحلة الأولى', amount: chunk, dueDate: '2024-04-01', status: 'مدفوعة' },
    { id: 'pm-3', label: 'إنجاز المرحلة الثانية', amount: chunk, dueDate: '2024-06-01', status: 'مستحقة' },
    { id: 'pm-4', label: 'إنجاز المرحلة الثالثة', amount: chunk, dueDate: '2024-08-01', status: 'مستحقة' },
    { id: 'pm-5', label: 'التسليم النهائي والقبول', amount: totalValue - chunk * 4, dueDate: '2024-10-01', status: 'متأخرة' },
  ]
}

const mockAmendments: Amendment[] = [
  { id: 'am-1', number: 'TA-001', description: 'تمديد مدة العقد 30 يوماً بسبب تأخر التوريد', valueChange: 0, date: '2024-04-15', status: 'معتمد' },
  { id: 'am-2', number: 'TA-002', description: 'إضافة بند توريد قطع غيار إضافية', valueChange: 45000, date: '2024-05-20', status: 'معتمد' },
  { id: 'am-3', number: 'TA-003', description: 'تعديل جدول الدفعات لربطها بالإنجاز الفعلي', valueChange: 0, date: '2024-06-10', status: 'قيد المراجعة' },
]

const mockDocuments: ContractDocument[] = [
  { id: 'doc-1', name: 'نسخة العقد الموقّعة.pdf', type: 'عقد', size: '2.4 MB', date: '2024-02-01' },
  { id: 'doc-2', name: 'الملحق الأول — المواصفات الفنية.pdf', type: 'ملحق', size: '1.8 MB', date: '2024-02-01' },
  { id: 'doc-3', name: 'الملحق الثاني — جدول الكميات والأسعار.xlsx', type: 'ملحق', size: '340 KB', date: '2024-02-01' },
  { id: 'doc-4', name: 'خطاب الضمان البنكي.pdf', type: 'ضمان', size: '580 KB', date: '2024-01-28' },
  { id: 'doc-5', name: 'شهادة التأمين.pdf', type: 'تأمين', size: '420 KB', date: '2024-01-30' },
  { id: 'doc-6', name: 'محضر الاستلام الابتدائي.pdf', type: 'محضر', size: '1.1 MB', date: '2024-05-15' },
]

const mockContractText = `بسم الله الرحمن الرحيم

عقد توريد/خدمات

الفريق الأول (الجهة): الشركة الوطنية للتقنية
الفريق الثاني (المورد): يحدد بحسب بيانات العقد

البند الأول: نطاق العمل
يلتزم الفريق الثاني بتوريد وتنفيذ جميع الأعمال المحددة في الملحق الفني المرفق بهذا العقد وفقاً للمواصفات والشروط المتفق عليها.

البند الثاني: مدة العقد
تبدأ مدة العقد من تاريخ التوقيع وتنتهي وفقاً للتاريخ المحدد في بيانات العقد، ما لم يتم تمديده باتفاق الطرفين.

البند الثالث: القيمة والدفعات
يلتزم الفريق الأول بدفع القيمة الإجمالية للعقد وفقاً لجدول الدفعات المرتبط بإنجاز المراحل المحددة.

البند الرابع: الضمانات
يقدم الفريق الثاني ضمان حسن تنفيذ بنسبة 5% من قيمة العقد، وضمان ابتدائي بنسبة 2%.

البند الخامس: الغرامات
في حال تأخر الفريق الثاني عن الجدول الزمني المتفق عليه، تُفرض غرامة تأخير بنسبة 1% من قيمة العقد عن كل أسبوع تأخير بحد أقصى 10%.`

function ContractDetailPage() {
  const { id } = Route.useParams()
  const contract = procurementContracts.find((c) => c.id === id)
  const [activeTab, setActiveTab] = useState<Tab>('info')

  if (!contract) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24">
          <span className="text-6xl mb-4">📄</span>
          <h2 className="text-xl font-bold text-gray-900">العقد غير موجود</h2>
          <Link to="/procurement/contracts" className="mt-4 text-sm text-emerald-600 hover:text-emerald-700">
            العودة لقائمة العقود
          </Link>
        </div>
      </AppLayout>
    )
  }

  const countdown = daysUntil(contract.endDate)
  const payments = getMockPayments(contract.totalValue)
  const paidAmount = payments.filter((p) => p.status === 'مدفوعة').reduce((s, p) => s + p.amount, 0)
  const paidPercent = Math.round((paidAmount / contract.totalValue) * 100)

  const tabs: { key: Tab; label: string }[] = [
    { key: 'info', label: 'معلومات العقد' },
    { key: 'payments', label: 'الدفعات' },
    { key: 'performance', label: 'الأداء' },
    { key: 'amendments', label: 'التعديلات' },
    { key: 'documents', label: 'المستندات' },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/contracts" className="hover:text-emerald-600 transition-colors">العقود</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">{contract.referenceNumber}</span>
        </nav>

        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{contract.title}</h1>
              <StatusBadge status={contract.status} large />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{contract.referenceNumber}</span>
              <span>·</span>
              <span className="font-medium">{contract.vendorName}</span>
              <span>·</span>
              <span className="font-medium text-gray-900">{formatCurrency(contract.totalValue)}</span>
            </div>
            <div className="mt-3 flex items-center gap-2">
              <span className="text-sm text-gray-500">ينتهي في:</span>
              <span className="text-sm font-bold text-gray-900">
                {new Date(contract.endDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                countdown === 'منتهي' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
              }`}>
                {countdown === 'منتهي' ? 'منتهي' : `متبقي ${countdown}`}
              </span>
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
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {activeTab === 'info' && <InfoTab contract={contract} />}
          {activeTab === 'payments' && <PaymentsTab payments={payments} totalValue={contract.totalValue} paidPercent={paidPercent} />}
          {activeTab === 'performance' && <PerformanceTab />}
          {activeTab === 'amendments' && <AmendmentsTab />}
          {activeTab === 'documents' && <DocumentsTab />}
        </div>
      </div>
    </AppLayout>
  )
}

function InfoTab({ contract }: { contract: typeof procurementContracts[number] }) {
  const linkedRFx = procurementRFxList.find((r) => r.title.includes(contract.title.split('—')[0]?.trim() || '___'))
  const linkedPR = purchaseRequests.find((pr) => pr.title.includes(contract.title.split('—')[0]?.trim() || '___'))

  return (
    <div className="p-6 space-y-8">
      <div>
        <h3 className="mb-4 text-sm font-bold text-gray-700">بيانات العقد</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <InfoField label="رقم العقد" value={contract.referenceNumber} />
          <InfoField label="عنوان العقد" value={contract.title} />
          <InfoField label="نوع العقد" value={contract.type} />
          <InfoField label="المورد" value={contract.vendorName} />
          <InfoField label="القيمة الإجمالية" value={formatCurrency(contract.totalValue)} />
          <InfoField label="نسبة الإنجاز" value={`${contract.completionPercentage}%`} />
          <InfoField label="تاريخ البداية" value={new Date(contract.startDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
          <InfoField label="تاريخ النهاية" value={new Date(contract.endDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
          <InfoField label="تاريخ الإنشاء" value={new Date(contract.createdAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })} />
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="mb-4 text-sm font-bold text-gray-700">المراجع المرتبطة</h3>
        <div className="flex flex-wrap gap-4">
          {linkedRFx ? (
            <Link to="/procurement/rfx/$id" params={{ id: linkedRFx.id }} className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm text-emerald-700 hover:bg-emerald-100 transition-colors">
              طلب العروض: {linkedRFx.referenceNumber}
            </Link>
          ) : (
            <span className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-400">لا يوجد RFx مرتبط</span>
          )}
          {linkedPR ? (
            <Link to="/procurement/requests/$id" params={{ id: linkedPR.id }} className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-700 hover:bg-blue-100 transition-colors">
              طلب الشراء: {linkedPR.referenceNumber}
            </Link>
          ) : (
            <span className="rounded-lg border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-400">لا يوجد طلب شراء مرتبط</span>
          )}
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="mb-4 text-sm font-bold text-gray-700">نص العقد</h3>
        <div className="rounded-lg bg-gray-50 p-5">
          <p className="text-sm leading-[1.9] text-gray-700 whitespace-pre-line">{mockContractText}</p>
        </div>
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

function PaymentsTab({ payments, totalValue, paidPercent }: { payments: PaymentMilestone[]; totalValue: number; paidPercent: number }) {
  return (
    <div className="p-6 space-y-6">
      <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm font-bold text-gray-700">مدفوع: {paidPercent}% من قيمة العقد</span>
          <span className="text-sm text-gray-500">{formatCurrency(Math.round(totalValue * paidPercent / 100))} / {formatCurrency(totalValue)}</span>
        </div>
        <div className="h-3 w-full rounded-full bg-gray-200 overflow-hidden">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${paidPercent}%` }}
          />
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="px-4 py-3 text-right font-medium text-gray-500">المرحلة</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">المبلغ</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">تاريخ الاستحقاق</th>
              <th className="px-4 py-3 text-right font-medium text-gray-500">الحالة</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {payments.map((p) => (
              <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3 font-medium text-gray-900">{p.label}</td>
                <td className="px-4 py-3 text-gray-900 whitespace-nowrap">{formatCurrency(p.amount)}</td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">
                  {new Date(p.dueDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                    p.status === 'مدفوعة'
                      ? 'bg-green-100 text-green-700 border-green-200'
                      : p.status === 'مستحقة'
                        ? 'bg-yellow-100 text-yellow-700 border-yellow-200'
                        : 'bg-red-100 text-red-700 border-red-200'
                  }`}>
                    {p.status}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function PerformanceTab() {
  const kpis = [
    { label: 'الالتزام بالمواعيد', value: 85, color: 'bg-emerald-500' },
    { label: 'جودة المخرجات', value: 90, color: 'bg-blue-500' },
    { label: 'الاستجابة', value: 75, color: 'bg-orange-500' },
  ]

  const overallRating = 4

  return (
    <div className="p-6 space-y-8">
      <div>
        <h3 className="mb-6 text-sm font-bold text-gray-700">مؤشرات الأداء الرئيسية</h3>
        <div className="grid gap-6 sm:grid-cols-3">
          {kpis.map((kpi) => (
            <div key={kpi.label} className="rounded-xl border border-gray-200 p-5">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-gray-700">{kpi.label}</span>
                <span className="text-lg font-bold text-gray-900">{kpi.value}%</span>
              </div>
              <div className="h-3 w-full rounded-full bg-gray-200 overflow-hidden">
                <div
                  className={`h-full rounded-full ${kpi.color} transition-all`}
                  style={{ width: `${kpi.value}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="border-t border-gray-100 pt-6">
        <h3 className="mb-4 text-sm font-bold text-gray-700">التقييم العام</h3>
        <div className="flex items-center gap-3">
          <div className="flex gap-1 text-2xl">
            {[1, 2, 3, 4, 5].map((star) => (
              <span key={star} className={star <= overallRating ? 'text-yellow-400' : 'text-gray-300'}>
                ★
              </span>
            ))}
          </div>
          <span className="text-lg font-bold text-gray-900">{overallRating} / 5</span>
        </div>
      </div>
    </div>
  )
}

function AmendmentsTab() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-right font-medium text-gray-500">رقم التعديل</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الوصف</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">تغيير القيمة</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">التاريخ</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الحالة</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {mockAmendments.map((am) => (
            <tr key={am.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-6 py-3 font-medium text-emerald-700">{am.number}</td>
              <td className="px-6 py-3 text-gray-700">{am.description}</td>
              <td className="px-6 py-3 whitespace-nowrap">
                {am.valueChange > 0 ? (
                  <span className="text-red-600 font-medium">+{formatCurrency(am.valueChange)}</span>
                ) : (
                  <span className="text-gray-400">—</span>
                )}
              </td>
              <td className="px-6 py-3 text-gray-600 whitespace-nowrap">
                {new Date(am.date).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
              </td>
              <td className="px-6 py-3">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  am.status === 'معتمد'
                    ? 'bg-green-100 text-green-700 border-green-200'
                    : 'bg-yellow-100 text-yellow-700 border-yellow-200'
                }`}>
                  {am.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function DocumentsTab() {
  return (
    <div className="divide-y divide-gray-100">
      {mockDocuments.map((doc) => (
        <div key={doc.id} className="flex items-center justify-between px-6 py-4 hover:bg-gray-50 transition-colors">
          <div className="flex items-center gap-4">
            <span className="text-2xl">
              {doc.type === 'عقد' ? '📑' : doc.type === 'ملحق' ? '📎' : doc.type === 'ضمان' ? '🏦' : doc.type === 'تأمين' ? '🛡️' : '📄'}
            </span>
            <div>
              <p className="text-sm font-medium text-gray-900">{doc.name}</p>
              <div className="flex items-center gap-3 mt-0.5">
                <span className="text-xs text-gray-400">{doc.type}</span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">{doc.size}</span>
                <span className="text-xs text-gray-400">·</span>
                <span className="text-xs text-gray-400">
                  {new Date(doc.date).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' })}
                </span>
              </div>
            </div>
          </div>
          <button type="button" className="rounded-lg border border-gray-300 px-4 py-2 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors">
            تحميل
          </button>
        </div>
      ))}
    </div>
  )
}
