import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList, purchaseRequests } from '~/lib/procurement-data'
import type { RFxStatus } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/rfx/$id')({
  component: RFxDetailPage,
})

function StatusBadge({ status, large }: { status: RFxStatus; large?: boolean }) {
  const config: Record<RFxStatus, { label: string; classes: string }> = {
    draft: { label: 'مسودة', classes: 'bg-gray-100 text-gray-600 border-gray-200' },
    published: { label: 'منشور', classes: 'bg-green-100 text-green-700 border-green-200' },
    closed: { label: 'مغلق', classes: 'bg-red-100 text-red-700 border-red-200' },
    evaluation: { label: 'قيد التقييم', classes: 'bg-orange-100 text-orange-700 border-orange-200' },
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

function getCountdown(closingDate: string): string {
  const now = new Date()
  const close = new Date(closingDate)
  const diff = close.getTime() - now.getTime()
  if (diff <= 0) return 'انتهى'
  const days = Math.floor(diff / (1000 * 60 * 60 * 24))
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
  if (days > 0) return `${days} يوم و ${hours} ساعة`
  return `${hours} ساعة`
}

type Tab = 'document' | 'responses' | 'inquiries' | 'activity'

const mockDocContent: { id: string; title: string; content: string }[] = [
  {
    id: 'sec-1',
    title: 'الفصل الأول: التعريفات والأحكام العامة',
    content: 'الجهة المالكة: يُقصد بها الجهة الحكومية أو شبه الحكومية صاحبة المشروع.\nالمقاول/المورد: الشخص الطبيعي أو الاعتباري المتعاقد مع الجهة لتنفيذ الأعمال.\nالعقد: الاتفاقية المبرمة بين الجهة والمقاول/المورد وتشمل جميع الملاحق.\n\nتخضع هذه المنافسة لأحكام نظام المنافسات والمشتريات الحكومية ولائحته التنفيذية. يجب على المتنافسين الالتزام بجميع الأنظمة واللوائح المعمول بها في المملكة العربية السعودية.',
  },
  {
    id: 'sec-2',
    title: 'الفصل الثاني: شروط التأهيل',
    content: 'يجب أن يكون المتنافس مسجلاً لدى وزارة التجارة وحاصلاً على سجل تجاري ساري المفعول.\nيجب تقديم شهادة الزكاة والدخل سارية المفعول وشهادة التأمينات الاجتماعية وشهادة السعودة.\nيجب ألا يقل رأس المال المسجل عن 500,000 ريال سعودي.\nيجب أن يكون لدى المتنافس خبرة لا تقل عن 5 سنوات في مجال العمل المطلوب.',
  },
  {
    id: 'sec-3',
    title: 'الفصل الثالث: المواصفات الفنية',
    content: 'يجب أن يلبي الحل المقدم جميع المتطلبات الوظيفية المحددة. يتوجب توفير واجهة مستخدم باللغة العربية تدعم الاتجاه من اليمين إلى اليسار (RTL).\nيجب أن يعمل النظام على بنية سحابية متوافقة مع متطلبات هيئة الحكومة الرقمية.\nالحد الأدنى لوقت التشغيل 99.9%.\nالالتزام بمعايير ISO 27001 و ISO 9001.',
  },
  {
    id: 'sec-4',
    title: 'الفصل الرابع: الشروط المالية',
    content: 'يجب تعبئة جدول الكميات والأسعار المرفق بشكل كامل ودقيق.\nالأسعار شاملة لجميع الضرائب والرسوم بما فيها ضريبة القيمة المضافة.\nيتم الدفع على دفعات مرتبطة بإنجاز المراحل وفقاً للجدول الزمني المعتمد.\nيحتجز 10% من كل دفعة كضمان حسن تنفيذ.',
  },
  {
    id: 'sec-5',
    title: 'الفصل الخامس: معايير التقييم',
    content: 'التقييم الفني (70%):\n- الحل التقني والمنهجية: 25%\n- فريق العمل والخبرات: 20%\n- الجدول الزمني وخطة التنفيذ: 15%\n- الدعم الفني والصيانة: 10%\n\nالتقييم المالي (30%):\nيتم احتساب الدرجة المالية بقسمة أقل عرض مالي على العرض المالي للمتنافس مضروباً في الوزن المالي.',
  },
]

interface VendorResponse {
  id: string
  vendorName: string
  submittedAt: string
  technicalComplete: boolean
  financialComplete: boolean
  status: 'مكتمل' | 'جزئي' | 'قيد المراجعة'
}

const mockResponses: VendorResponse[] = [
  { id: 'vr-1', vendorName: 'شركة المتحدة للتقنية', submittedAt: '2024-03-10T14:30:00Z', technicalComplete: true, financialComplete: true, status: 'مكتمل' },
  { id: 'vr-2', vendorName: 'شركة ديلويت العربية', submittedAt: '2024-03-12T09:15:00Z', technicalComplete: true, financialComplete: true, status: 'مكتمل' },
  { id: 'vr-3', vendorName: 'مؤسسة الحلول الرقمية', submittedAt: '2024-03-13T16:45:00Z', technicalComplete: true, financialComplete: false, status: 'جزئي' },
  { id: 'vr-4', vendorName: 'شركة الابتكار للاستشارات', submittedAt: '2024-03-14T11:00:00Z', technicalComplete: true, financialComplete: true, status: 'قيد المراجعة' },
  { id: 'vr-5', vendorName: 'شركة النظم العربية للبرمجيات', submittedAt: '2024-03-14T22:50:00Z', technicalComplete: false, financialComplete: false, status: 'جزئي' },
]

interface Inquiry {
  id: string
  vendorName: string
  question: string
  answer: string
  askedAt: string
  answeredAt?: string
}

const mockInquiries: Inquiry[] = [
  {
    id: 'inq-1',
    vendorName: 'شركة المتحدة للتقنية',
    question: 'هل يمكن تمديد الموعد النهائي لتقديم العروض أسبوعاً إضافياً نظراً لحجم المشروع؟',
    answer: 'تم النظر في الطلب ولا يمكن تمديد الموعد. يرجى الالتزام بالجدول الزمني المعتمد.',
    askedAt: '2024-02-20T10:00:00Z',
    answeredAt: '2024-02-22T14:00:00Z',
  },
  {
    id: 'inq-2',
    vendorName: 'شركة ديلويت العربية',
    question: 'هل يمكن تقديم العرض الفني والمالي في مظروف واحد أم يجب فصلهما؟',
    answer: 'يجب تقديم العرض الفني والعرض المالي في مظروفين منفصلين ومختومين وفقاً لما هو مذكور في كراسة الشروط.',
    askedAt: '2024-02-25T09:30:00Z',
    answeredAt: '2024-02-26T11:00:00Z',
  },
  {
    id: 'inq-3',
    vendorName: 'مؤسسة الحلول الرقمية',
    question: 'هل يشترط أن يكون فريق العمل المقترح متواجداً في الرياض أم يمكن العمل عن بُعد؟',
    answer: 'يُفضل تواجد مدير المشروع والفريق الأساسي في الرياض. يمكن لبقية الفريق العمل عن بُعد بشرط الالتزام بساعات العمل المحلية.',
    askedAt: '2024-03-01T08:00:00Z',
    answeredAt: '2024-03-03T10:00:00Z',
  },
]

interface ActivityEvent {
  id: string
  action: string
  user: string
  timestamp: string
  icon: string
}

function getMockTimeline(rfxId: string): ActivityEvent[] {
  return [
    { id: 'ev-1', action: 'تم إنشاء طلب العروض', user: 'سارة القحطاني', timestamp: '2024-02-10T10:00:00Z', icon: '📋' },
    { id: 'ev-2', action: 'تمت المراجعة القانونية لكراسة الشروط', user: 'نورة الشمري', timestamp: '2024-02-12T14:00:00Z', icon: '⚖️' },
    { id: 'ev-3', action: 'تم اعتماد كراسة الشروط', user: 'فهد الحربي', timestamp: '2024-02-14T09:00:00Z', icon: '✅' },
    { id: 'ev-4', action: 'تم نشر طلب العروض', user: 'سارة القحطاني', timestamp: '2024-02-15T08:00:00Z', icon: '📨' },
    { id: 'ev-5', action: 'تم إرسال الدعوات إلى الموردين', user: 'النظام', timestamp: '2024-02-15T08:05:00Z', icon: '📧' },
    { id: 'ev-6', action: 'استلام استفسار من شركة المتحدة للتقنية', user: 'النظام', timestamp: '2024-02-20T10:00:00Z', icon: '❓' },
    { id: 'ev-7', action: 'تم الرد على الاستفسار', user: 'سارة القحطاني', timestamp: '2024-02-22T14:00:00Z', icon: '💬' },
    { id: 'ev-8', action: `استلام عرض — شركة المتحدة للتقنية (${rfxId})`, user: 'النظام', timestamp: '2024-03-10T14:30:00Z', icon: '📥' },
    { id: 'ev-9', action: 'استلام عرض — شركة ديلويت العربية', user: 'النظام', timestamp: '2024-03-12T09:15:00Z', icon: '📥' },
  ]
}

function RFxDetailPage() {
  const { id } = Route.useParams()
  const rfx = procurementRFxList.find((r) => r.id === id)
  const [activeTab, setActiveTab] = useState<Tab>('document')

  if (!rfx) {
    return (
      <AppLayout>
        <div className="flex flex-col items-center justify-center py-24">
          <span className="text-6xl mb-4">🔍</span>
          <h2 className="text-xl font-bold text-gray-900">طلب العروض غير موجود</h2>
          <Link to="/procurement/rfx" className="mt-4 text-sm text-emerald-600 hover:text-emerald-700">
            العودة لقائمة طلبات العروض
          </Link>
        </div>
      </AppLayout>
    )
  }

  const linkedPR = purchaseRequests.find((pr) => pr.id === rfx.linkedPurchaseRequestId)
  const countdown = getCountdown(rfx.closingDate)
  const timeline = getMockTimeline(rfx.id)

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: 'document', label: 'كراسة الشروط' },
    { key: 'responses', label: 'العروض المستلمة', count: rfx.responsesReceived },
    { key: 'inquiries', label: 'الاستفسارات', count: mockInquiries.length },
    { key: 'activity', label: 'النشاط', count: timeline.length },
  ]

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/rfx" className="hover:text-emerald-600 transition-colors">طلبات العروض</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">{rfx.referenceNumber}</span>
        </nav>

        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-gray-900">{rfx.title}</h1>
              <StatusBadge status={rfx.status} large />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{rfx.referenceNumber}</span>
              <span>·</span>
              <span className="font-medium">{rfx.type}</span>
              <span>·</span>
              <span className="font-medium text-gray-900">{formatCurrency(rfx.estimatedValue)}</span>
              {linkedPR && (
                <>
                  <span>·</span>
                  <Link to="/procurement/requests/$id" params={{ id: linkedPR.id }} className="text-emerald-600 hover:text-emerald-700">
                    {linkedPR.referenceNumber}
                  </Link>
                </>
              )}
            </div>
            {/* Countdown */}
            <div className="mt-3 flex items-center gap-2">
              <span className="text-sm text-gray-500">الموعد النهائي:</span>
              <span className={`text-sm font-bold ${countdown === 'انتهى' ? 'text-red-600' : 'text-emerald-700'}`}>
                {new Date(rfx.closingDate).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric' })}
              </span>
              <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                countdown === 'انتهى' ? 'bg-red-100 text-red-700' : 'bg-emerald-100 text-emerald-700'
              }`}>
                {countdown === 'انتهى' ? 'انتهت المهلة' : `متبقي ${countdown}`}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {rfx.status === 'draft' && (
              <>
                <Link
                  to="/procurement/rfx/new"
                  className="rounded-lg border border-gray-300 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  تعديل
                </Link>
                <button type="button" className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors">
                  نشر
                </button>
              </>
            )}
            {rfx.status === 'published' && (
              <button type="button" className="rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-red-700 transition-colors">
                إغلاق الاستلام
              </button>
            )}
            {rfx.status === 'closed' && (
              <Link
                to="/procurement/evaluation"
                className="rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
              >
                بدء التقييم
              </Link>
            )}
          </div>
        </div>

        {/* Stats cards */}
        <div className="grid gap-4 sm:grid-cols-4">
          <StatCard label="الموردون المدعوون" value={rfx.vendorsInvited.toString()} icon="🏢" />
          <StatCard label="العروض المستلمة" value={rfx.responsesReceived.toString()} icon="📥" />
          <StatCard label="نسبة الاستجابة" value={rfx.vendorsInvited ? `${Math.round((rfx.responsesReceived / rfx.vendorsInvited) * 100)}%` : '0%'} icon="📊" />
          <StatCard label="القيمة التقديرية" value={formatCurrency(rfx.estimatedValue)} icon="💰" />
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

        {/* Tab content */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {activeTab === 'document' && <DocumentTab />}
          {activeTab === 'responses' && <ResponsesTab />}
          {activeTab === 'inquiries' && <InquiriesTab />}
          {activeTab === 'activity' && <ActivityTab events={timeline} />}
        </div>
      </div>
    </AppLayout>
  )
}

function StatCard({ label, value, icon }: { label: string; value: string; icon: string }) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="text-2xl">{icon}</span>
        <div>
          <p className="text-xs font-medium text-gray-400">{label}</p>
          <p className="text-lg font-bold text-gray-900">{value}</p>
        </div>
      </div>
    </div>
  )
}

function DocumentTab() {
  const [expandedSection, setExpandedSection] = useState<string | null>('sec-1')

  return (
    <div className="divide-y divide-gray-100">
      {mockDocContent.map((section) => (
        <div key={section.id}>
          <button
            type="button"
            onClick={() => setExpandedSection(expandedSection === section.id ? null : section.id)}
            className="flex w-full items-center justify-between px-6 py-4 text-right hover:bg-gray-50 transition-colors"
          >
            <span className="text-sm font-bold text-gray-900">{section.title}</span>
            <span className={`text-gray-400 transition-transform ${expandedSection === section.id ? 'rotate-180' : ''}`}>
              ▼
            </span>
          </button>
          {expandedSection === section.id && (
            <div className="px-6 pb-6">
              <div className="rounded-lg bg-gray-50 p-5">
                <p className="text-sm leading-[1.9] text-gray-700 whitespace-pre-line">{section.content}</p>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function ResponsesTab() {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-gray-200 bg-gray-50">
            <th className="px-6 py-3 text-right font-medium text-gray-500 w-12">#</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">المورد</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">تاريخ التقديم</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">العرض الفني</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">العرض المالي</th>
            <th className="px-6 py-3 text-right font-medium text-gray-500">الحالة</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {mockResponses.map((resp, idx) => (
            <tr key={resp.id} className="hover:bg-gray-50 transition-colors">
              <td className="px-6 py-3 text-gray-400">{idx + 1}</td>
              <td className="px-6 py-3 font-medium text-gray-900">{resp.vendorName}</td>
              <td className="px-6 py-3 text-gray-600 whitespace-nowrap">
                {new Date(resp.submittedAt).toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
              </td>
              <td className="px-6 py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  resp.technicalComplete ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {resp.technicalComplete ? '✓ مكتمل' : '✗ ناقص'}
                </span>
              </td>
              <td className="px-6 py-3">
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  resp.financialComplete ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                }`}>
                  {resp.financialComplete ? '✓ مكتمل' : '✗ ناقص'}
                </span>
              </td>
              <td className="px-6 py-3">
                <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                  resp.status === 'مكتمل'
                    ? 'bg-green-100 text-green-700 border-green-200'
                    : resp.status === 'جزئي'
                      ? 'bg-orange-100 text-orange-700 border-orange-200'
                      : 'bg-blue-100 text-blue-700 border-blue-200'
                }`}>
                  {resp.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function InquiriesTab() {
  return (
    <div className="divide-y divide-gray-100">
      {mockInquiries.map((inq) => (
        <div key={inq.id} className="p-6 space-y-3">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">❓</span>
              <span className="text-sm font-bold text-gray-900">{inq.vendorName}</span>
            </div>
            <span className="text-xs text-gray-400 whitespace-nowrap">
              {new Date(inq.askedAt).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
            </span>
          </div>
          <div className="rounded-lg bg-gray-50 p-4">
            <p className="text-sm leading-relaxed text-gray-700">{inq.question}</p>
          </div>
          {inq.answer && (
            <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-4">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xs font-bold text-emerald-700">الرد الرسمي</span>
                {inq.answeredAt && (
                  <span className="text-[10px] text-emerald-500">
                    {new Date(inq.answeredAt).toLocaleDateString('ar-SA', { month: 'short', day: 'numeric' })}
                  </span>
                )}
              </div>
              <p className="text-sm leading-relaxed text-emerald-900">{inq.answer}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function ActivityTab({ events }: { events: ActivityEvent[] }) {
  return (
    <div className="p-6">
      <div className="relative">
        {events.map((ev, idx) => {
          const isLast = idx === events.length - 1
          return (
            <div key={ev.id} className="flex gap-4 pb-6 last:pb-0">
              <div className="flex flex-col items-center">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-lg">
                  {ev.icon}
                </div>
                {!isLast && <div className="w-0.5 flex-1 mt-1 bg-gray-200" />}
              </div>
              <div className="flex-1 min-w-0 pb-2">
                <p className="text-sm text-gray-700">
                  <span className="font-medium text-gray-900">{ev.user}</span>
                  {' — '}{ev.action}
                </p>
                <p className="mt-0.5 text-xs text-gray-400">
                  {new Date(ev.timestamp).toLocaleDateString('ar-SA', { year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
