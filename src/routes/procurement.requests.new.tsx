import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useState, useCallback } from 'react'
import { AppLayout } from '~/components/AppLayout'

export const Route = createFileRoute('/procurement/requests/new')({
  component: NewPurchaseRequest,
})

// ===== Types =====

interface FormItem {
  id: string
  description: string
  quantity: number
  unit: string
  unitPrice: number
}

interface EvalCriterion {
  id: string
  name: string
  weight: number
}

interface QualReq {
  key: string
  label: string
  checked: boolean
  extraValue?: string
}

interface ApprovalStep {
  role: string
  name: string
  type: 'إلزامية' | 'استشارية'
}

interface FormState {
  title: string
  type: string
  method: string
  department: string
  costCenter: string
  estimatedValue: string
  priority: string
  requiredDate: string
  description: string
  technicalSpecs: string
  items: FormItem[]
  localContentTarget: number
  localContentWeight: string
  qualificationReqs: QualReq[]
  initialGuarantee: string
  finalGuarantee: string
  evalCriteria: EvalCriterion[]
}

// ===== Constants =====

const steps = ['معلومات أساسية', 'تفاصيل الاحتياج', 'متطلبات إضافية', 'مسار الموافقات', 'مراجعة وإرسال']

const typeOptions = ['شراء مباشر', 'خدمة', 'مشروع', 'تجديد عقد', 'صيانة']
const methodOptions = ['منافسة عامة', 'منافسة محدودة', 'شراء مباشر', 'اتفاقية إطارية', 'مزاد عكسي']
const deptOptions = ['تقنية المعلومات', 'الموارد البشرية', 'المالية', 'التشغيل']
const costCenterOptions = ['CC-100 تقنية المعلومات', 'CC-200 الموارد البشرية', 'CC-300 المالية', 'CC-400 التشغيل', 'CC-500 الإدارة العامة']
const unitOptions = ['قطعة', 'طن', 'متر', 'ساعة', 'شهر', 'سنة', 'باقة', 'رخصة', 'جهاز', 'خدمة']

const defaultQualReqs: QualReq[] = [
  { key: 'cr', label: 'سجل تجاري ساري', checked: true },
  { key: 'contractor', label: 'شهادة تصنيف مقاولين', checked: false },
  { key: 'iso', label: 'شهادة ISO', checked: false },
  { key: 'experience', label: 'خبرة سابقة', checked: true, extraValue: '3' },
  { key: 'financial', label: 'ملاءة مالية', checked: false, extraValue: '' },
  { key: 'other', label: 'أخرى', checked: false, extraValue: '' },
]

const defaultEvalCriteria: EvalCriterion[] = [
  { id: 'ev-1', name: 'السعر', weight: 30 },
  { id: 'ev-2', name: 'الحل التقني', weight: 25 },
  { id: 'ev-3', name: 'الخبرة السابقة', weight: 20 },
  { id: 'ev-4', name: 'الفريق', weight: 15 },
  { id: 'ev-5', name: 'المحتوى المحلي', weight: 10 },
]

function createEmptyItem(): FormItem {
  return { id: `item-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, description: '', quantity: 1, unit: 'قطعة', unitPrice: 0 }
}

const initialForm: FormState = {
  title: '',
  type: '',
  method: '',
  department: '',
  costCenter: '',
  estimatedValue: '',
  priority: 'medium',
  requiredDate: '',
  description: '',
  technicalSpecs: '',
  items: [createEmptyItem()],
  localContentTarget: 40,
  localContentWeight: '10%',
  qualificationReqs: defaultQualReqs,
  initialGuarantee: '2',
  finalGuarantee: '5',
  evalCriteria: defaultEvalCriteria,
}

// ===== Main Component =====

function NewPurchaseRequest() {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState<FormState>(initialForm)
  const navigate = useNavigate()

  const updateField = useCallback(<K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }))
  }, [])

  const canGoNext = () => {
    if (step === 0) return form.title && form.type && form.method && form.department && form.estimatedValue && form.requiredDate
    if (step === 1) return form.items.length > 0 && form.items.every((i) => i.description && i.quantity > 0)
    return true
  }

  const handleSaveDraft = () => {
    navigate({ to: '/procurement/requests' })
  }

  const handleSubmit = () => {
    navigate({ to: '/procurement/requests' })
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/requests" className="hover:text-emerald-600 transition-colors">طلبات الشراء</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">طلب جديد</span>
        </nav>

        <h1 className="text-2xl font-bold text-gray-900">إنشاء طلب شراء جديد</h1>

        {/* Progress Steps */}
        <div className="rounded-xl border border-gray-200 bg-white px-6 py-4 shadow-sm">
          <div className="flex items-center justify-between">
            {steps.map((label, idx) => (
              <div key={idx} className="flex items-center flex-1">
                <div className="flex items-center gap-2">
                  <div className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    idx < step ? 'bg-emerald-500 text-white' :
                    idx === step ? 'bg-emerald-600 text-white ring-4 ring-emerald-100' :
                    'bg-gray-200 text-gray-500'
                  }`}>
                    {idx < step ? '✓' : idx + 1}
                  </div>
                  <span className={`text-xs font-medium hidden sm:inline ${idx <= step ? 'text-emerald-700' : 'text-gray-400'}`}>
                    {label}
                  </span>
                </div>
                {idx < steps.length - 1 && (
                  <div className={`mx-3 h-0.5 flex-1 rounded ${idx < step ? 'bg-emerald-400' : 'bg-gray-200'}`} />
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Content with AI Sidebar */}
        <div className="flex gap-6">
          <div className="flex-1 min-w-0">
            <div className="rounded-xl border border-gray-200 bg-white shadow-sm">
              {step === 0 && <Step1BasicInfo form={form} updateField={updateField} />}
              {step === 1 && <Step2Details form={form} updateField={updateField} />}
              {step === 2 && <Step3Requirements form={form} updateField={updateField} />}
              {step === 3 && <Step4Approvals form={form} />}
              {step === 4 && <Step5Review form={form} />}
            </div>

            {/* Navigation */}
            <div className="mt-6 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setStep((s) => Math.max(0, s - 1))}
                disabled={step === 0}
                className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-40 transition-colors"
              >
                رجوع
              </button>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleSaveDraft}
                  className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  حفظ كمسودة
                </button>
                {step < steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => setStep((s) => Math.min(steps.length - 1, s + 1))}
                    disabled={!canGoNext()}
                    className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-40 transition-colors"
                  >
                    التالي ←
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleSubmit}
                    className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
                  >
                    إرسال للموافقة
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* AI Sidebar */}
          {step < 4 && <AISidebar form={form} step={step} />}
        </div>
      </div>
    </AppLayout>
  )
}

// ===== AI Sidebar =====
// TODO: Connect to AI engine for dynamic suggestions

function AISidebar({ form, step }: { form: FormState; step: number }) {
  const suggestions: { icon: string; text: string; type: 'info' | 'warning' | 'success' }[] = []
  const val = parseFloat(form.estimatedValue) || 0

  if (step === 0) {
    if (val > 500_000 && form.method === 'شراء مباشر') {
      suggestions.push({ icon: '⚠️', text: `بناءً على القيمة (${val.toLocaleString('ar-SA')} ريال)، أسلوب التعاقد المناسب: منافسة عامة`, type: 'warning' })
    }
    if (val > 0 && val <= 500_000 && !form.method) {
      suggestions.push({ icon: '💡', text: `بناءً على القيمة (${val.toLocaleString('ar-SA')} ريال)، يمكنك استخدام الشراء المباشر أو المنافسة المحدودة`, type: 'info' })
    }
    if (form.type === 'تجديد عقد') {
      suggestions.push({ icon: '⚠️', text: 'يوجد طلب مشابه (#PR-2024-008) تم إنشاؤه الشهر الماضي — هل هو مكرر؟', type: 'warning' })
    }
    if (form.type === 'شراء مباشر' && form.department === 'تقنية المعلومات') {
      suggestions.push({ icon: '💡', text: 'يوجد اتفاقية إطارية نشطة مع شركة المتحدة للتقنية تغطي هذا النوع من المشتريات', type: 'info' })
    }
    if (form.priority === 'urgent') {
      suggestions.push({ icon: '⚡', text: 'الطلبات العاجلة تتطلب مبرر موثّق ولها مسار موافقة مختصر', type: 'info' })
    }
  }

  if (step === 1) {
    const itemsTotal = form.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)
    if (val > 0 && itemsTotal > 0 && Math.abs(itemsTotal - val) > val * 0.1) {
      suggestions.push({ icon: '⚠️', text: `إجمالي البنود (${itemsTotal.toLocaleString('ar-SA')} ر.س) يختلف عن القيمة التقديرية (${val.toLocaleString('ar-SA')} ر.س) بأكثر من 10%`, type: 'warning' })
    }
    if (!form.description || form.description.length < 50) {
      suggestions.push({ icon: '💡', text: 'ننصح بكتابة وصف تفصيلي للاحتياج (50 حرف على الأقل) لتسهيل عملية المراجعة', type: 'info' })
    }
  }

  if (step === 2) {
    const totalWeight = form.evalCriteria.reduce((s, c) => s + c.weight, 0)
    if (totalWeight !== 100) {
      suggestions.push({ icon: '⚠️', text: `مجموع أوزان معايير التقييم = ${totalWeight}% — يجب أن يساوي 100%`, type: 'warning' })
    }
    const priceWeight = form.evalCriteria.find((c) => c.name === 'السعر')?.weight || 0
    if (form.method === 'منافسة عامة' && priceWeight < 40) {
      suggestions.push({ icon: '🤖', text: `معيار السعر (${priceWeight}%) — النظام يوصي بحد أدنى 40% للمنافسات العامة`, type: 'warning' })
    }
  }

  if (step === 3) {
    suggestions.push({ icon: '✅', text: 'تم تحديد مسار الموافقات تلقائياً بناءً على القيمة التقديرية ونوع الطلب', type: 'success' })
  }

  if (suggestions.length === 0) {
    suggestions.push({ icon: '🤖', text: 'مساعد الذكاء الاصطناعي جاهز — أكمل تعبئة البيانات وسيظهر لك اقتراحات', type: 'info' })
  }

  return (
    <div className="hidden lg:block w-72 shrink-0">
      <div className="sticky top-24 rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <span className="text-lg">🤖</span>
          <h3 className="text-sm font-bold text-emerald-800">مساعد الذكاء الاصطناعي</h3>
        </div>
        <div className="space-y-3">
          {suggestions.map((s, idx) => (
            <div key={idx} className={`rounded-lg p-3 text-xs leading-relaxed ${
              s.type === 'warning' ? 'bg-yellow-50 border border-yellow-200 text-yellow-800' :
              s.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' :
              'bg-white border border-gray-200 text-gray-700'
            }`}>
              <span className="ml-1">{s.icon}</span>
              {s.text}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ===== Step 1: Basic Info =====

function Step1BasicInfo({ form, updateField }: { form: FormState; updateField: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  return (
    <div className="p-6 space-y-5">
      <h2 className="text-lg font-bold text-gray-900 mb-4">① معلومات أساسية</h2>
      <Field label="عنوان الطلب" required>
        <input type="text" value={form.title} onChange={(e) => updateField('title', e.target.value)} placeholder="مثال: توريد أجهزة حاسب آلي" className="input-field" />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="نوع الطلب" required>
          <select value={form.type} onChange={(e) => updateField('type', e.target.value)} className="input-field">
            <option value="">اختر النوع</option>
            {typeOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="أسلوب التعاقد المقترح" required>
          <select value={form.method} onChange={(e) => updateField('method', e.target.value)} className="input-field">
            <option value="">اختر الأسلوب</option>
            {methodOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="القسم الطالب" required>
          <select value={form.department} onChange={(e) => updateField('department', e.target.value)} className="input-field">
            <option value="">اختر القسم</option>
            {deptOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="مركز التكلفة">
          <select value={form.costCenter} onChange={(e) => updateField('costCenter', e.target.value)} className="input-field">
            <option value="">اختر مركز التكلفة</option>
            {costCenterOptions.map((o) => <option key={o} value={o}>{o}</option>)}
          </select>
        </Field>
        <Field label="القيمة التقديرية (ريال سعودي)" required>
          <input type="number" value={form.estimatedValue} onChange={(e) => updateField('estimatedValue', e.target.value)} placeholder="0" min="0" className="input-field" />
        </Field>
        <Field label="تاريخ الاحتياج" required>
          <input type="date" value={form.requiredDate} onChange={(e) => updateField('requiredDate', e.target.value)} className="input-field" />
        </Field>
      </div>
      <Field label="الأولوية">
        <div className="flex gap-4">
          {[
            { value: 'low', label: 'عادية' },
            { value: 'medium', label: 'متوسطة' },
            { value: 'high', label: 'عالية' },
            { value: 'urgent', label: 'عاجلة' },
          ].map((opt) => (
            <label key={opt.value} className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                name="priority"
                value={opt.value}
                checked={form.priority === opt.value}
                onChange={(e) => updateField('priority', e.target.value)}
                className="accent-emerald-600"
              />
              <span className="text-sm text-gray-700">{opt.label}</span>
            </label>
          ))}
        </div>
      </Field>
    </div>
  )
}

// ===== Step 2: Details =====

function Step2Details({ form, updateField }: { form: FormState; updateField: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  const addItem = () => updateField('items', [...form.items, createEmptyItem()])
  const removeItem = (id: string) => {
    if (form.items.length <= 1) return
    updateField('items', form.items.filter((i) => i.id !== id))
  }
  const updateItem = (id: string, field: keyof FormItem, value: any) => {
    updateField('items', form.items.map((i) => i.id === id ? { ...i, [field]: value } : i))
  }
  const itemsTotal = form.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">② تفاصيل الاحتياج</h2>

      <Field label="الوصف التفصيلي">
        <textarea
          value={form.description}
          onChange={(e) => updateField('description', e.target.value)}
          rows={4}
          placeholder="اكتب وصفاً تفصيلياً للاحتياج..."
          className="input-field"
        />
      </Field>

      {/* Items Table */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-700">جدول البنود</h3>
          <button type="button" onClick={addItem} className="text-xs font-medium text-emerald-600 hover:text-emerald-700">
            + إضافة بند
          </button>
        </div>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-10">#</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500">وصف البند</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-20">الكمية</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-28">الوحدة</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-32">السعر التقديري</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-32">الإجمالي</th>
                <th className="px-3 py-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {form.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="px-3 py-2 text-gray-400">{idx + 1}</td>
                  <td className="px-3 py-2">
                    <input type="text" value={item.description} onChange={(e) => updateItem(item.id, 'description', e.target.value)} placeholder="وصف البند" className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={item.quantity} onChange={(e) => updateItem(item.id, 'quantity', parseInt(e.target.value) || 0)} min="1" className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                  </td>
                  <td className="px-3 py-2">
                    <select value={item.unit} onChange={(e) => updateItem(item.id, 'unit', e.target.value)} className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none">
                      {unitOptions.map((u) => <option key={u} value={u}>{u}</option>)}
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={item.unitPrice} onChange={(e) => updateItem(item.id, 'unitPrice', parseFloat(e.target.value) || 0)} min="0" className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                  </td>
                  <td className="px-3 py-2 font-medium text-gray-900 whitespace-nowrap">
                    {(item.quantity * item.unitPrice).toLocaleString('ar-SA')} ر.س
                  </td>
                  <td className="px-3 py-2">
                    {form.items.length > 1 && (
                      <button type="button" onClick={() => removeItem(item.id)} className="text-red-400 hover:text-red-600 transition-colors" title="حذف">
                        🗑️
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-gray-50 border-t-2 border-gray-300">
                <td colSpan={5} className="px-3 py-2 text-left font-bold text-gray-900">المجموع</td>
                <td className="px-3 py-2 font-bold text-emerald-700 whitespace-nowrap">{itemsTotal.toLocaleString('ar-SA')} ر.س</td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      <Field label="المواصفات الفنية">
        <textarea
          value={form.technicalSpecs}
          onChange={(e) => updateField('technicalSpecs', e.target.value)}
          rows={3}
          placeholder="اكتب المواصفات الفنية المطلوبة أو ارفع ملف..."
          className="input-field"
        />
      </Field>

      {/* File Upload Area */}
      <div>
        <h3 className="mb-2 text-sm font-bold text-gray-700">المرفقات</h3>
        <div className="rounded-lg border-2 border-dashed border-gray-300 p-8 text-center hover:border-emerald-400 transition-colors cursor-pointer">
          <span className="text-4xl">📎</span>
          <p className="mt-2 text-sm font-medium text-gray-600">اسحب الملفات هنا أو اضغط لاختيار ملف</p>
          <p className="mt-1 text-xs text-gray-400">PDF, Word, Excel, صور — الحد الأقصى 10 MB</p>
        </div>
      </div>
    </div>
  )
}

// ===== Step 3: Requirements =====

function Step3Requirements({ form, updateField }: { form: FormState; updateField: <K extends keyof FormState>(k: K, v: FormState[K]) => void }) {
  const totalWeight = form.evalCriteria.reduce((s, c) => s + c.weight, 0)

  const updateQualReq = (key: string, field: 'checked' | 'extraValue', value: any) => {
    updateField('qualificationReqs', form.qualificationReqs.map((q) => q.key === key ? { ...q, [field]: value } : q))
  }
  const updateCriterion = (id: string, field: 'name' | 'weight', value: any) => {
    updateField('evalCriteria', form.evalCriteria.map((c) => c.id === id ? { ...c, [field]: value } : c))
  }
  const addCriterion = () => {
    updateField('evalCriteria', [...form.evalCriteria, { id: `ev-${Date.now()}`, name: '', weight: 0 }])
  }
  const removeCriterion = (id: string) => {
    if (form.evalCriteria.length <= 1) return
    updateField('evalCriteria', form.evalCriteria.filter((c) => c.id !== id))
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">③ متطلبات إضافية</h2>

      {/* Local Content */}
      <div className="rounded-lg border border-gray-200 p-4 space-y-4">
        <h3 className="text-sm font-bold text-gray-700">المحتوى المحلي</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="نسبة المحتوى المحلي المستهدفة">
            <div className="flex items-center gap-3">
              <input
                type="range"
                min="0"
                max="100"
                value={form.localContentTarget}
                onChange={(e) => updateField('localContentTarget', parseInt(e.target.value))}
                className="flex-1 accent-emerald-600"
              />
              <span className="text-sm font-bold text-emerald-700 w-12 text-center">{form.localContentTarget}%</span>
            </div>
          </Field>
          <Field label="وزن المحتوى المحلي في التقييم">
            <select value={form.localContentWeight} onChange={(e) => updateField('localContentWeight', e.target.value)} className="input-field">
              {['0%', '10%', '20%', '30%', '40%'].map((o) => <option key={o} value={o}>{o}</option>)}
            </select>
          </Field>
        </div>
      </div>

      {/* Qualification Requirements */}
      <div className="rounded-lg border border-gray-200 p-4 space-y-3">
        <h3 className="text-sm font-bold text-gray-700">متطلبات التأهيل</h3>
        {form.qualificationReqs.map((req) => (
          <div key={req.key} className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer flex-1">
              <input
                type="checkbox"
                checked={req.checked}
                onChange={(e) => updateQualReq(req.key, 'checked', e.target.checked)}
                className="accent-emerald-600 h-4 w-4"
              />
              <span className="text-sm text-gray-700">{req.label}</span>
            </label>
            {req.key === 'experience' && req.checked && (
              <input
                type="number"
                value={req.extraValue || ''}
                onChange={(e) => updateQualReq(req.key, 'extraValue', e.target.value)}
                placeholder="سنوات"
                className="w-20 rounded border border-gray-200 px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none"
              />
            )}
            {req.key === 'financial' && req.checked && (
              <input
                type="text"
                value={req.extraValue || ''}
                onChange={(e) => updateQualReq(req.key, 'extraValue', e.target.value)}
                placeholder="حد أدنى (ر.س)"
                className="w-32 rounded border border-gray-200 px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none"
              />
            )}
            {req.key === 'other' && req.checked && (
              <input
                type="text"
                value={req.extraValue || ''}
                onChange={(e) => updateQualReq(req.key, 'extraValue', e.target.value)}
                placeholder="حدد..."
                className="flex-1 rounded border border-gray-200 px-2 py-1 text-xs focus:border-emerald-500 focus:outline-none"
              />
            )}
          </div>
        ))}
      </div>

      {/* Guarantees */}
      <div className="rounded-lg border border-gray-200 p-4">
        <h3 className="text-sm font-bold text-gray-700 mb-3">الضمانات</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="الضمان الابتدائي (%)">
            <input type="number" value={form.initialGuarantee} onChange={(e) => updateField('initialGuarantee', e.target.value)} min="0" max="10" className="input-field" />
          </Field>
          <Field label="الضمان النهائي (%)">
            <input type="number" value={form.finalGuarantee} onChange={(e) => updateField('finalGuarantee', e.target.value)} min="0" max="15" className="input-field" />
          </Field>
        </div>
      </div>

      {/* Evaluation Criteria */}
      <div className="rounded-lg border border-gray-200 p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-gray-700">معايير التقييم</h3>
          <div className="flex items-center gap-3">
            <span className={`text-xs font-bold ${totalWeight === 100 ? 'text-emerald-600' : 'text-red-600'}`}>
              المجموع: {totalWeight}%
              {totalWeight !== 100 && ' ⚠️'}
            </span>
            <button type="button" onClick={addCriterion} className="text-xs font-medium text-emerald-600 hover:text-emerald-700">+ إضافة</button>
          </div>
        </div>
        <div className="overflow-x-auto rounded-lg border border-gray-200">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-3 py-2 text-right font-medium text-gray-500">المعيار</th>
                <th className="px-3 py-2 text-right font-medium text-gray-500 w-32">الوزن (%)</th>
                <th className="px-3 py-2 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {form.evalCriteria.map((c) => (
                <tr key={c.id}>
                  <td className="px-3 py-2">
                    <input type="text" value={c.name} onChange={(e) => updateCriterion(c.id, 'name', e.target.value)} className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                  </td>
                  <td className="px-3 py-2">
                    <input type="number" value={c.weight} onChange={(e) => updateCriterion(c.id, 'weight', parseInt(e.target.value) || 0)} min="0" max="100" className="w-full rounded border border-gray-200 px-2 py-1.5 text-sm focus:border-emerald-500 focus:outline-none" />
                  </td>
                  <td className="px-3 py-2">
                    {form.evalCriteria.length > 1 && (
                      <button type="button" onClick={() => removeCriterion(c.id)} className="text-red-400 hover:text-red-600">🗑️</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

// ===== Step 4: Approval Flow =====

function Step4Approvals({ form }: { form: FormState }) {
  const val = parseFloat(form.estimatedValue) || 0
  const steps: ApprovalStep[] = [
    { role: 'مدير القسم', name: 'محمد العتيبي', type: 'إلزامية' },
    { role: 'المشتريات', name: 'سارة القحطاني', type: 'إلزامية' },
  ]
  if (val >= 100_000) steps.push({ role: 'المالية', name: 'خالد الدوسري', type: 'إلزامية' })
  if (val >= 500_000) steps.push({ role: 'القانونية', name: 'نورة الشمري', type: 'إلزامية' })
  if (val >= 2_000_000) steps.push({ role: 'المدير العام', name: 'فهد الحربي', type: 'إلزامية' })

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-lg font-bold text-gray-900 mb-2">④ مسار الموافقات</h2>
      <p className="text-sm text-gray-500 mb-4">
        تم تحديد المسار تلقائياً بناءً على القيمة التقديرية ({val.toLocaleString('ar-SA')} ر.س) ونوع الطلب ({form.type || '—'})
      </p>

      <div className="relative">
        {steps.map((s, idx) => (
          <div key={idx} className="flex gap-4 pb-8 last:pb-0">
            <div className="flex flex-col items-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-emerald-300 bg-emerald-50 text-sm font-bold text-emerald-700">
                {idx + 1}
              </div>
              {idx < steps.length - 1 && <div className="w-0.5 flex-1 mt-1 bg-emerald-200" />}
            </div>
            <div className="flex-1 rounded-lg border border-gray-200 bg-white p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-bold text-gray-900">{s.role}</p>
                  <p className="text-xs text-gray-500">{s.name}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-emerald-100 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-emerald-700">
                    {s.type}
                  </span>
                  <span className="text-xs text-gray-400">متسلسل</span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-lg border border-dashed border-gray-300 p-4 text-center">
        <button type="button" className="text-sm font-medium text-emerald-600 hover:text-emerald-700">
          + إضافة موافِق إضافي
        </button>
      </div>
    </div>
  )
}

// ===== Step 5: Review =====
// TODO: Connect to AI review engine

function Step5Review({ form }: { form: FormState }) {
  const val = parseFloat(form.estimatedValue) || 0
  const itemsTotal = form.items.reduce((s, i) => s + i.quantity * i.unitPrice, 0)
  const totalWeight = form.evalCriteria.reduce((s, c) => s + c.weight, 0)

  const checks: { icon: string; text: string; ok: boolean }[] = [
    { icon: '✅', text: 'جميع الحقول الإلزامية مكتملة', ok: !!(form.title && form.type && form.method && form.department && form.estimatedValue && form.requiredDate) },
    { icon: '✅', text: 'أسلوب التعاقد متوافق مع القيمة', ok: !(val > 500_000 && form.method === 'شراء مباشر') },
    { icon: form.description && form.description.length >= 50 ? '✅' : '⚠️', text: form.description && form.description.length >= 50 ? 'الوصف التفصيلي كافي' : 'المواصفات الفنية قصيرة — ننصح بإضافة تفاصيل أكثر', ok: !!(form.description && form.description.length >= 50) },
    { icon: totalWeight === 100 ? '✅' : '⚠️', text: totalWeight === 100 ? 'مجموع معايير التقييم صحيح (100%)' : `مجموع معايير التقييم = ${totalWeight}% — يجب أن يساوي 100%`, ok: totalWeight === 100 },
  ]

  const priceWeight = form.evalCriteria.find((c) => c.name === 'السعر')?.weight || 0
  if (form.method === 'منافسة عامة' && priceWeight < 40) {
    checks.push({ icon: '🤖', text: `معيار السعر (${priceWeight}%) — النظام يوصي بحد أدنى 40% للمنافسات العامة`, ok: false })
  }

  return (
    <div className="p-6 space-y-6">
      <h2 className="text-lg font-bold text-gray-900 mb-4">⑤ مراجعة وإرسال</h2>

      {/* AI Review Card */}
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="text-lg">🤖</span>
          <h3 className="text-sm font-bold text-emerald-800">مراجعة الذكاء الاصطناعي</h3>
        </div>
        <div className="space-y-2">
          {checks.map((c, idx) => (
            <div key={idx} className={`flex items-start gap-2 text-xs ${c.ok ? 'text-emerald-700' : 'text-yellow-700'}`}>
              <span>{c.icon}</span>
              <span>{c.text}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Summary */}
      <div className="space-y-4">
        <SummarySection title="المعلومات الأساسية">
          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryField label="العنوان" value={form.title || '—'} />
            <SummaryField label="النوع" value={form.type || '—'} />
            <SummaryField label="أسلوب التعاقد" value={form.method || '—'} />
            <SummaryField label="القسم" value={form.department || '—'} />
            <SummaryField label="القيمة التقديرية" value={val > 0 ? `${val.toLocaleString('ar-SA')} ر.س` : '—'} />
            <SummaryField label="تاريخ الاحتياج" value={form.requiredDate || '—'} />
            <SummaryField label="الأولوية" value={form.priority === 'urgent' ? 'عاجلة' : form.priority === 'high' ? 'عالية' : form.priority === 'low' ? 'عادية' : 'متوسطة'} />
            <SummaryField label="مركز التكلفة" value={form.costCenter || '—'} />
          </div>
        </SummarySection>

        <SummarySection title="البنود">
          <div className="text-sm text-gray-700">
            <p>{form.items.filter((i) => i.description).length} بنود — إجمالي: {itemsTotal.toLocaleString('ar-SA')} ر.س</p>
          </div>
        </SummarySection>

        <SummarySection title="المتطلبات الإضافية">
          <div className="grid gap-3 sm:grid-cols-2">
            <SummaryField label="المحتوى المحلي" value={`${form.localContentTarget}% (وزن ${form.localContentWeight})`} />
            <SummaryField label="الضمانات" value={`ابتدائي ${form.initialGuarantee}% — نهائي ${form.finalGuarantee}%`} />
            <SummaryField label="متطلبات التأهيل" value={`${form.qualificationReqs.filter((q) => q.checked).length} متطلبات`} />
            <SummaryField label="معايير التقييم" value={`${form.evalCriteria.length} معايير (${totalWeight}%)`} />
          </div>
        </SummarySection>
      </div>
    </div>
  )
}

// ===== Shared Components =====

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label className="mb-1.5 block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 mr-1">*</span>}
      </label>
      {children}
    </div>
  )
}

function SummarySection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <h3 className="text-sm font-bold text-gray-900 mb-3">{title}</h3>
      {children}
    </div>
  )
}

function SummaryField({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <p className="text-xs text-gray-400">{label}</p>
      <p className="text-sm font-medium text-gray-900">{value}</p>
    </div>
  )
}
