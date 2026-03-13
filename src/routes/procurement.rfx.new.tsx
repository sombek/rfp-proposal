import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { purchaseRequests, procurementVendors } from '~/lib/procurement-data'
import type { RFxType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/rfx/new')({
  component: NewRFxPage,
})

const STEPS = [
  { key: 'basics', label: 'بيانات أساسية' },
  { key: 'dates', label: 'المواعيد والشروط' },
  { key: 'document', label: 'كراسة الشروط' },
  { key: 'attachments', label: 'المرفقات' },
  { key: 'review', label: 'مراجعة ونشر' },
] as const

type StepKey = (typeof STEPS)[number]['key']

const rfxTypeCards: { value: RFxType; label: string; description: string }[] = [
  { value: 'RFP', label: 'طلب عروض — RFP', description: 'طلب عروض فنية ومالية شاملة من الموردين المؤهلين' },
  { value: 'RFQ', label: 'طلب أسعار — RFQ', description: 'طلب عروض أسعار لبنود محددة المواصفات' },
  { value: 'RFI', label: 'طلب معلومات — RFI', description: 'استكشاف الحلول المتاحة في السوق قبل الطرح' },
  { value: 'مزاد عكسي', label: 'مزاد عكسي', description: 'مزايدة عكسية للحصول على أفضل سعر تنافسي' },
]

interface DocumentSection {
  id: string
  title: string
  children?: { id: string; title: string; content: string }[]
  content: string
}

const defaultDocSections: DocumentSection[] = [
  {
    id: 'ch1',
    title: 'الفصل الأول: التعريفات والأحكام العامة',
    content: '',
    children: [
      { id: 'ch1-1', title: '1.1 المصطلحات والتعريفات', content: '' },
      { id: 'ch1-2', title: '1.2 نطاق العمل', content: '' },
      { id: 'ch1-3', title: '1.3 الأحكام العامة', content: '' },
    ],
  },
  {
    id: 'ch2',
    title: 'الفصل الثاني: شروط التأهيل',
    content: '',
    children: [
      { id: 'ch2-1', title: '2.1 المتطلبات القانونية', content: '' },
      { id: 'ch2-2', title: '2.2 المتطلبات المالية', content: '' },
      { id: 'ch2-3', title: '2.3 الخبرة والمشاريع المرجعية', content: '' },
    ],
  },
  {
    id: 'ch3',
    title: 'الفصل الثالث: المواصفات الفنية',
    content: '',
    children: [
      { id: 'ch3-1', title: '3.1 المتطلبات الوظيفية', content: '' },
      { id: 'ch3-2', title: '3.2 المتطلبات التقنية', content: '' },
      { id: 'ch3-3', title: '3.3 معايير الجودة', content: '' },
    ],
  },
  {
    id: 'ch4',
    title: 'الفصل الرابع: الشروط المالية',
    content: '',
    children: [
      { id: 'ch4-1', title: '4.1 جدول الكميات والأسعار', content: '' },
      { id: 'ch4-2', title: '4.2 شروط الدفع', content: '' },
    ],
  },
  {
    id: 'ch5',
    title: 'الفصل الخامس: معايير التقييم',
    content: '',
    children: [
      { id: 'ch5-1', title: '5.1 المعايير الفنية ونسبة الأوزان', content: '' },
      { id: 'ch5-2', title: '5.2 المعايير المالية', content: '' },
    ],
  },
  {
    id: 'ch6',
    title: 'الفصل السادس: الجدول الزمني',
    content: '',
    children: [
      { id: 'ch6-1', title: '6.1 مراحل التنفيذ', content: '' },
      { id: 'ch6-2', title: '6.2 المعالم الرئيسية', content: '' },
    ],
  },
  {
    id: 'ch7',
    title: 'الفصل السابع: الملاحق',
    content: '',
    children: [
      { id: 'ch7-1', title: '7.1 نماذج إلزامية', content: '' },
      { id: 'ch7-2', title: '7.2 قائمة المستندات المطلوبة', content: '' },
    ],
  },
]

const mockSectionContent: Record<string, string> = {
  'ch1-1': 'الجهة المالكة: يُقصد بها الجهة الحكومية أو شبه الحكومية صاحبة المشروع.\nالمقاول/المورد: الشخص الطبيعي أو الاعتباري المتعاقد مع الجهة لتنفيذ الأعمال.\nالعقد: الاتفاقية المبرمة بين الجهة والمقاول/المورد وتشمل جميع الملاحق.\nالكراسة: وثيقة الشروط والمواصفات هذه وجميع ملحقاتها.\nالعرض: الوثائق المقدمة من المتنافس استجابةً لهذه الكراسة.',
  'ch1-2': 'يشمل نطاق العمل توريد وتركيب وتشغيل جميع المكونات المطلوبة وفقاً للمواصفات الفنية المحددة في الفصل الثالث من هذه الكراسة. يتضمن النطاق أيضاً تقديم التدريب اللازم للمستخدمين وتوفير الدعم الفني خلال فترة الضمان.',
  'ch1-3': 'تخضع هذه المنافسة لأحكام نظام المنافسات والمشتريات الحكومية ولائحته التنفيذية. يجب على المتنافسين الالتزام بجميع الأنظمة واللوائح المعمول بها في المملكة العربية السعودية.',
  'ch2-1': 'يجب أن يكون المتنافس مسجلاً لدى وزارة التجارة وحاصلاً على سجل تجاري ساري المفعول. يجب تقديم شهادة الزكاة والدخل سارية المفعول وشهادة التأمينات الاجتماعية وشهادة السعودة.',
  'ch2-2': 'يجب ألا يقل رأس المال المسجل عن 500,000 ريال سعودي. تقديم القوائم المالية المدققة لآخر ثلاث سنوات مالية. يجب أن تكون النسب المالية ضمن المعدلات المقبولة.',
  'ch2-3': 'يجب أن يكون لدى المتنافس خبرة لا تقل عن 5 سنوات في مجال العمل المطلوب. تقديم ما لا يقل عن 3 مشاريع مرجعية مماثلة تم تنفيذها بنجاح خلال الخمس سنوات الأخيرة.',
  'ch3-1': 'يجب أن يلبي الحل المقدم جميع المتطلبات الوظيفية المحددة في هذا القسم. يتوجب توفير واجهة مستخدم باللغة العربية تدعم الاتجاه من اليمين إلى اليسار (RTL). يجب دعم التكامل مع الأنظمة القائمة عبر واجهات برمجة التطبيقات (APIs).',
  'ch3-2': 'يجب أن يعمل النظام على بنية سحابية متوافقة مع متطلبات هيئة الحكومة الرقمية. يجب الالتزام بمعايير الأمن السيبراني الصادرة عن الهيئة الوطنية للأمن السيبراني (NCA). الحد الأدنى لوقت التشغيل 99.9%.',
  'ch3-3': 'يجب الالتزام بمعايير ISO 27001 لأمن المعلومات ومعايير ISO 9001 لإدارة الجودة. تقديم خطة ضمان الجودة وآلية الاختبار والقبول.',
  'ch4-1': 'يجب تعبئة جدول الكميات والأسعار المرفق بشكل كامل ودقيق. الأسعار شاملة لجميع الضرائب والرسوم بما فيها ضريبة القيمة المضافة. لا يجوز تعديل بنود جدول الكميات أو إضافة بنود جديدة.',
  'ch4-2': 'يتم الدفع على دفعات مرتبطة بإنجاز المراحل وفقاً للجدول الزمني المعتمد. يحتجز 10% من كل دفعة كضمان حسن تنفيذ. تصرف الدفعات خلال 30 يوم عمل من تاريخ اعتماد المطالبة.',
  'ch5-1': 'التقييم الفني (70%):\n- الحل التقني والمنهجية: 25%\n- فريق العمل والخبرات: 20%\n- الجدول الزمني وخطة التنفيذ: 15%\n- الدعم الفني والصيانة: 10%',
  'ch5-2': 'التقييم المالي (30%):\n- يتم احتساب الدرجة المالية بقسمة أقل عرض مالي على العرض المالي للمتنافس مضروباً في الوزن المالي.\n- يجب ألا يتجاوز العرض المالي القيمة التقديرية بنسبة 15%.',
  'ch6-1': 'المرحلة الأولى: التحليل والتصميم (8 أسابيع)\nالمرحلة الثانية: التطوير والتخصيص (12 أسبوع)\nالمرحلة الثالثة: الاختبار والتكامل (6 أسابيع)\nالمرحلة الرابعة: التدريب والتشغيل التجريبي (4 أسابيع)\nالمرحلة الخامسة: الإطلاق والدعم (مستمر)',
  'ch6-2': 'M1: اعتماد وثيقة التحليل — نهاية الأسبوع 8\nM2: إكمال التطوير — نهاية الأسبوع 20\nM3: اجتياز اختبارات القبول — نهاية الأسبوع 26\nM4: إطلاق النظام — نهاية الأسبوع 30',
  'ch7-1': 'نموذج خطاب التقديم\nنموذج الإقرار والتعهد\nنموذج بيانات المتنافس\nنموذج الخبرات السابقة\nنموذج فريق العمل المقترح',
  'ch7-2': 'نسخة من السجل التجاري\nشهادة الزكاة والدخل\nشهادة التأمينات الاجتماعية\nشهادة السعودة\nالقوائم المالية المدققة\nشهادات الخبرة والمشاريع المرجعية\nالضمان البنكي الابتدائي',
}

const mockTemplates = [
  { id: 't1', name: 'نموذج خطاب التقديم.docx', size: '45 KB', icon: '📝' },
  { id: 't2', name: 'جدول الكميات والأسعار.xlsx', size: '120 KB', icon: '📊' },
  { id: 't3', name: 'نموذج بيانات المتنافس.pdf', size: '85 KB', icon: '📄' },
]

function NewRFxPage() {
  const [currentStep, setCurrentStep] = useState(0)
  const [form, setForm] = useState({
    linkedPRId: '',
    type: '' as RFxType | '',
    title: '',
    refNumber: 'RFX-2024-007',
    vendorTargeting: 'all' as 'all' | 'selected' | 'single',
    selectedVendors: [] as string[],
    publishDate: '',
    bookletDeadline: '',
    inquiriesDeadline: '',
    submissionDeadline: '',
    envelopeOpenDate: '',
    offerValidityDays: '90',
    bookletPrice: '1000',
    initialGuarantee: '2',
  })

  const [docSections, setDocSections] = useState<DocumentSection[]>(defaultDocSections)
  const [activeSection, setActiveSection] = useState<string>('ch1-1')
  const [aiPanelMessage, setAiPanelMessage] = useState('')
  const [uploadedFiles, setUploadedFiles] = useState<string[]>([])

  const activeContent = findSectionContent(docSections, activeSection)
  const activeSectionTitle = findSectionTitle(docSections, activeSection)

  const approvedPRs = purchaseRequests.filter((pr) => pr.status === 'approved' || pr.status === 'in_progress')

  function updateField<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: val }))
  }

  function updateSectionContent(sectionId: string, content: string) {
    setDocSections((prev) =>
      prev.map((ch) => {
        if (ch.id === sectionId) return { ...ch, content }
        if (ch.children) {
          return {
            ...ch,
            children: ch.children.map((sub) =>
              sub.id === sectionId ? { ...sub, content } : sub,
            ),
          }
        }
        return ch
      }),
    )
  }

  function handleGenerateSection() {
    const mock = mockSectionContent[activeSection]
    if (mock) {
      updateSectionContent(activeSection, mock)
      setAiPanelMessage('تم توليد المحتوى بنجاح لقسم: ' + activeSectionTitle)
    } else {
      setAiPanelMessage('لا يوجد محتوى متاح لهذا القسم حالياً')
    }
  }

  function handleGenerateAll() {
    setDocSections((prev) =>
      prev.map((ch) => ({
        ...ch,
        content: mockSectionContent[ch.id] || ch.content,
        children: ch.children?.map((sub) => ({
          ...sub,
          content: mockSectionContent[sub.id] || sub.content,
        })),
      })),
    )
    setAiPanelMessage('تم توليد محتوى كراسة الشروط بالكامل')
  }

  function handleComplianceCheck() {
    setAiPanelMessage('مراجعة الامتثال:\n✅ متوافق مع نظام المنافسات والمشتريات\n⚠️ يُنصح بإضافة تفاصيل أكثر في قسم معايير التقييم\n✅ الشروط المالية مكتملة')
  }

  function handleFileUpload() {
    setUploadedFiles((prev) => [...prev, `مستند_${prev.length + 1}.pdf`])
  }

  const canGoNext = () => {
    if (currentStep === 0) return form.type !== '' && form.title !== ''
    return true
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/rfx" className="hover:text-emerald-600 transition-colors">طلبات العروض</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">إنشاء RFx جديد</span>
        </nav>

        <h1 className="text-2xl font-bold text-gray-900">إنشاء طلب عروض جديد</h1>

        {/* Progress bar */}
        <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            {STEPS.map((step, idx) => (
              <div key={step.key} className="flex items-center flex-1 last:flex-initial">
                <button
                  type="button"
                  onClick={() => idx <= currentStep && setCurrentStep(idx)}
                  className={`flex items-center gap-2 ${idx <= currentStep ? 'cursor-pointer' : 'cursor-default'}`}
                >
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    idx < currentStep
                      ? 'bg-emerald-600 text-white'
                      : idx === currentStep
                        ? 'bg-emerald-100 text-emerald-700 ring-2 ring-emerald-600'
                        : 'bg-gray-100 text-gray-400'
                  }`}>
                    {idx < currentStep ? '✓' : idx + 1}
                  </div>
                  <span className={`text-sm font-medium whitespace-nowrap ${
                    idx === currentStep ? 'text-emerald-700' : idx < currentStep ? 'text-gray-700' : 'text-gray-400'
                  }`}>
                    {step.label}
                  </span>
                </button>
                {idx < STEPS.length - 1 && (
                  <div className={`mx-3 h-0.5 flex-1 ${idx < currentStep ? 'bg-emerald-500' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Step content */}
        <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
          {currentStep === 0 && (
            <div className="p-6 space-y-6">
              <h2 className="text-lg font-bold text-gray-900">بيانات أساسية</h2>

              <div className="grid gap-6 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">ربط بطلب شراء</label>
                  <select
                    value={form.linkedPRId}
                    onChange={(e) => updateField('linkedPRId', e.target.value)}
                    className="input-field"
                  >
                    <option value="">— اختياري —</option>
                    {approvedPRs.map((pr) => (
                      <option key={pr.id} value={pr.id}>
                        {pr.referenceNumber} — {pr.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">الرقم المرجعي</label>
                  <input type="text" value={form.refNumber} readOnly className="input-field bg-gray-50 text-gray-500" />
                </div>
              </div>

              <div>
                <label className="mb-3 block text-sm font-medium text-gray-700">نوع طلب العروض</label>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {rfxTypeCards.map((card) => (
                    <button
                      key={card.value}
                      type="button"
                      onClick={() => updateField('type', card.value)}
                      className={`rounded-xl border-2 p-4 text-right transition-all ${
                        form.type === card.value
                          ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
                          : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                      }`}
                    >
                      <p className={`text-sm font-bold ${form.type === card.value ? 'text-emerald-700' : 'text-gray-900'}`}>
                        {card.label}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-gray-500">{card.description}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">عنوان طلب العروض</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="أدخل عنوان طلب العروض..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-3 block text-sm font-medium text-gray-700">استهداف الموردين</label>
                <div className="flex flex-wrap gap-3">
                  {[
                    { value: 'all' as const, label: 'جميع الموردين المؤهلين' },
                    { value: 'selected' as const, label: 'موردون محددون' },
                    { value: 'single' as const, label: 'مورد واحد (شراء مباشر)' },
                  ].map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => updateField('vendorTargeting', opt.value)}
                      className={`rounded-lg border-2 px-4 py-2.5 text-sm font-medium transition-all ${
                        form.vendorTargeting === opt.value
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-700'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {form.vendorTargeting === 'selected' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">اختيار الموردين</label>
                  <div className="max-h-48 overflow-y-auto rounded-lg border border-gray-200 p-3 space-y-2">
                    {procurementVendors.filter((v) => v.status === 'active').map((v) => (
                      <label key={v.id} className="flex items-center gap-3 rounded-md p-2 hover:bg-gray-50 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.selectedVendors.includes(v.id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              updateField('selectedVendors', [...form.selectedVendors, v.id])
                            } else {
                              updateField('selectedVendors', form.selectedVendors.filter((id) => id !== v.id))
                            }
                          }}
                          className="h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                        />
                        <span className="text-sm text-gray-700">{v.name}</span>
                        <span className="text-xs text-gray-400 mr-auto">{v.classification}</span>
                      </label>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {currentStep === 1 && (
            <div className="p-6 space-y-6">
              <h2 className="text-lg font-bold text-gray-900">المواعيد والشروط</h2>

              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">تاريخ النشر</label>
                  <input type="date" value={form.publishDate} onChange={(e) => updateField('publishDate', e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">آخر موعد لشراء الكراسة</label>
                  <input type="date" value={form.bookletDeadline} onChange={(e) => updateField('bookletDeadline', e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">آخر موعد للاستفسارات</label>
                  <input type="date" value={form.inquiriesDeadline} onChange={(e) => updateField('inquiriesDeadline', e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">الموعد النهائي لتقديم العروض</label>
                  <input type="date" value={form.submissionDeadline} onChange={(e) => updateField('submissionDeadline', e.target.value)} className="input-field" />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-gray-700">تاريخ فتح المظاريف</label>
                  <input type="date" value={form.envelopeOpenDate} onChange={(e) => updateField('envelopeOpenDate', e.target.value)} className="input-field" />
                </div>
              </div>

              <div className="border-t border-gray-100 pt-6">
                <h3 className="mb-4 text-sm font-bold text-gray-700">شروط مالية</h3>
                <div className="grid gap-6 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">مدة صلاحية العرض (يوم)</label>
                    <input type="number" value={form.offerValidityDays} onChange={(e) => updateField('offerValidityDays', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">سعر الكراسة (ر.س)</label>
                    <input type="number" value={form.bookletPrice} onChange={(e) => updateField('bookletPrice', e.target.value)} className="input-field" />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-gray-700">الضمان الابتدائي (%)</label>
                    <input type="number" value={form.initialGuarantee} onChange={(e) => updateField('initialGuarantee', e.target.value)} className="input-field" />
                  </div>
                </div>
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="flex h-[600px]">
              {/* Left sidebar: document tree */}
              <div className="w-64 shrink-0 border-l border-gray-200 overflow-y-auto bg-gray-50 p-4">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-sm font-bold text-gray-700">أقسام الكراسة</h3>
                </div>
                <div className="space-y-1">
                  {docSections.map((ch) => (
                    <div key={ch.id}>
                      <button
                        type="button"
                        onClick={() => setActiveSection(ch.id)}
                        className={`w-full text-right rounded-md px-3 py-2 text-xs font-bold transition-colors ${
                          activeSection === ch.id
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'text-gray-700 hover:bg-gray-100'
                        }`}
                      >
                        {ch.title}
                      </button>
                      {ch.children?.map((sub) => (
                        <button
                          key={sub.id}
                          type="button"
                          onClick={() => setActiveSection(sub.id)}
                          className={`w-full text-right rounded-md pr-6 pl-3 py-1.5 text-[11px] transition-colors ${
                            activeSection === sub.id
                              ? 'bg-emerald-50 text-emerald-700 font-medium'
                              : 'text-gray-500 hover:bg-gray-100 hover:text-gray-700'
                          }`}
                        >
                          {sub.title}
                          {sub.content && <span className="mr-1 text-emerald-500">●</span>}
                        </button>
                      ))}
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleGenerateAll}
                  className="mt-4 w-full rounded-lg bg-emerald-600 px-3 py-2 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
                >
                  توليد كراسة كاملة
                </button>
              </div>

              {/* Center: editor */}
              <div className="flex-1 flex flex-col p-6">
                <h3 className="mb-3 text-sm font-bold text-gray-900">{activeSectionTitle}</h3>
                <textarea
                  value={activeContent}
                  onChange={(e) => updateSectionContent(activeSection, e.target.value)}
                  placeholder="أدخل محتوى هذا القسم..."
                  className="input-field flex-1 resize-none leading-relaxed"
                />
              </div>

              {/* Right: AI assistant */}
              <div className="w-72 shrink-0 border-r border-gray-200 bg-gray-50 p-4 flex flex-col">
                <h3 className="mb-4 text-sm font-bold text-gray-700">مساعد الذكاء الاصطناعي</h3>
                <div className="space-y-3">
                  {/* TODO: Connect to AI service for content generation */}
                  <button
                    type="button"
                    onClick={handleGenerateSection}
                    className="w-full rounded-lg bg-emerald-600 px-3 py-2.5 text-xs font-medium text-white hover:bg-emerald-700 transition-colors"
                  >
                    توليد محتوى
                  </button>
                  {/* TODO: Connect to AI service for compliance review */}
                  <button
                    type="button"
                    onClick={handleComplianceCheck}
                    className="w-full rounded-lg border border-emerald-300 px-3 py-2.5 text-xs font-medium text-emerald-700 hover:bg-emerald-50 transition-colors"
                  >
                    مراجعة امتثال
                  </button>
                </div>
                {aiPanelMessage && (
                  <div className="mt-4 rounded-lg bg-white border border-gray-200 p-3 text-xs leading-relaxed text-gray-700 whitespace-pre-line flex-1 overflow-y-auto">
                    {aiPanelMessage}
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="p-6 space-y-6">
              <h2 className="text-lg font-bold text-gray-900">المرفقات</h2>

              <div
                onClick={handleFileUpload}
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 p-12 transition-colors hover:border-emerald-400 hover:bg-emerald-50/30"
              >
                <span className="text-4xl mb-3">📎</span>
                <p className="text-sm font-medium text-gray-600">اضغط لرفع الملفات أو اسحبها هنا</p>
                <p className="mt-1 text-xs text-gray-400">PDF, Word, Excel — حد أقصى 25 MB لكل ملف</p>
              </div>

              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-gray-700">الملفات المرفوعة</h3>
                  {uploadedFiles.map((f, i) => (
                    <div key={i} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">📄</span>
                        <span className="text-sm text-gray-700">{f}</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setUploadedFiles((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-xs text-red-500 hover:text-red-600"
                      >
                        حذف
                      </button>
                    </div>
                  ))}
                </div>
              )}

              <div>
                <h3 className="mb-3 text-sm font-bold text-gray-700">النماذج الجاهزة</h3>
                <div className="space-y-2">
                  {mockTemplates.map((t) => (
                    <div key={t.id} className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 hover:bg-gray-50 transition-colors">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{t.icon}</span>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{t.name}</p>
                          <p className="text-xs text-gray-400">{t.size}</p>
                        </div>
                      </div>
                      <button type="button" className="text-xs font-medium text-emerald-600 hover:text-emerald-700">
                        تحميل النموذج
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="p-6 space-y-6">
              <h2 className="text-lg font-bold text-gray-900">مراجعة ونشر</h2>

              {/* Summary */}
              <div className="rounded-lg border border-gray-200 bg-gray-50 p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-700">ملخص طلب العروض</h3>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  <SummaryField label="الرقم المرجعي" value={form.refNumber} />
                  <SummaryField label="النوع" value={form.type || '—'} />
                  <SummaryField label="العنوان" value={form.title || '—'} />
                  <SummaryField label="طلب الشراء المرتبط" value={form.linkedPRId ? purchaseRequests.find((p) => p.id === form.linkedPRId)?.referenceNumber || '—' : 'غير مرتبط'} />
                  <SummaryField label="استهداف الموردين" value={form.vendorTargeting === 'all' ? 'جميع الموردين' : form.vendorTargeting === 'selected' ? `${form.selectedVendors.length} مورد` : 'مورد واحد'} />
                  <SummaryField label="تاريخ النشر" value={form.publishDate || '—'} />
                  <SummaryField label="الموعد النهائي" value={form.submissionDeadline || '—'} />
                  <SummaryField label="سعر الكراسة" value={form.bookletPrice + ' ر.س'} />
                  <SummaryField label="الضمان الابتدائي" value={form.initialGuarantee + '%'} />
                </div>
              </div>

              {/* AI compliance checks */}
              <div className="rounded-lg border border-gray-200 bg-white p-5 space-y-4">
                <h3 className="text-sm font-bold text-gray-700">فحوصات الامتثال</h3>
                <div className="space-y-3">
                  <ComplianceCheck
                    status="pass"
                    title="الالتزام بنظام المنافسات والمشتريات"
                    description="جميع الشروط الإلزامية متوفرة وفقاً لنظام المنافسات والمشتريات الحكومية"
                  />
                  <ComplianceCheck
                    status="warning"
                    title="اكتمال كراسة الشروط"
                    description="يُنصح بإضافة تفاصيل إضافية في قسم معايير التقييم لضمان الشفافية"
                  />
                  <ComplianceCheck
                    status="fail"
                    title="المواعيد النظامية"
                    description="تأكد من أن فترة تقديم العروض لا تقل عن 30 يوم عمل للمنافسات التي تزيد قيمتها عن 500,000 ر.س"
                  />
                </div>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
                >
                  نشر
                </button>
                <button
                  type="button"
                  className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  حفظ كمسودة
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Navigation buttons */}
        {currentStep < 4 && (
          <div className="flex items-center justify-between">
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((s) => s - 1)}
              className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 transition-colors"
            >
              السابق
            </button>
            <button
              type="button"
              disabled={!canGoNext()}
              onClick={() => setCurrentStep((s) => s + 1)}
              className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors"
            >
              التالي
            </button>
          </div>
        )}
      </div>
    </AppLayout>
  )
}

function findSectionContent(sections: DocumentSection[], id: string): string {
  for (const ch of sections) {
    if (ch.id === id) return ch.content
    if (ch.children) {
      const sub = ch.children.find((s) => s.id === id)
      if (sub) return sub.content
    }
  }
  return ''
}

function findSectionTitle(sections: DocumentSection[], id: string): string {
  for (const ch of sections) {
    if (ch.id === id) return ch.title
    if (ch.children) {
      const sub = ch.children.find((s) => s.id === id)
      if (sub) return sub.title
    }
  }
  return ''
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 mb-1">{label}</p>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  )
}

function ComplianceCheck({ status, title, description }: { status: 'pass' | 'warning' | 'fail'; title: string; description: string }) {
  const icon = status === 'pass' ? '✅' : status === 'warning' ? '⚠️' : '❌'
  const borderColor = status === 'pass' ? 'border-green-200 bg-green-50/50' : status === 'warning' ? 'border-orange-200 bg-orange-50/50' : 'border-red-200 bg-red-50/50'
  return (
    <div className={`flex items-start gap-3 rounded-lg border p-4 ${borderColor}`}>
      <span className="text-lg shrink-0">{icon}</span>
      <div>
        <p className="text-sm font-medium text-gray-900">{title}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-gray-600">{description}</p>
      </div>
    </div>
  )
}
