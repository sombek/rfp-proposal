import { createFileRoute, Link } from '@tanstack/react-router'
import { useState } from 'react'
import { AppLayout } from '~/components/AppLayout'
import { procurementRFxList, procurementVendors } from '~/lib/procurement-data'
import type { ContractType } from '~/lib/procurement-types'

export const Route = createFileRoute('/procurement/contracts/new')({
  component: NewContractPage,
})

function formatCurrency(v: number) {
  return v.toLocaleString('ar-SA') + ' ر.س'
}

const templateCards: { value: ContractType | 'أشغال عامة'; label: string; description: string; icon: string }[] = [
  { value: 'توريد', label: 'توريد', description: 'عقد توريد مواد أو أجهزة أو معدات', icon: '📦' },
  { value: 'خدمات', label: 'خدمات', description: 'عقد تقديم خدمات متنوعة', icon: '🔧' },
  { value: 'أشغال عامة', label: 'أشغال عامة', description: 'عقد أعمال إنشائية أو تشغيلية', icon: '🏗️' },
  { value: 'استشارات', label: 'استشارات', description: 'عقد خدمات استشارية متخصصة', icon: '💼' },
  { value: 'صيانة', label: 'صيانة', description: 'عقد صيانة دورية أو تصحيحية', icon: '⚙️' },
  { value: 'اتفاقية إطارية', label: 'اتفاقية إطارية', description: 'اتفاقية إطارية طويلة المدة', icon: '📋' },
]

function NewContractPage() {
  const [form, setForm] = useState({
    linkedRFxId: '',
    template: '' as ContractType | 'أشغال عامة' | '',
    title: '',
    vendorId: '',
    value: '',
    startDate: '',
    endDate: '',
    paymentSchedule: 'milestones' as 'milestones' | 'monthly' | 'quarterly' | 'upon_completion',
  })

  const [showAiMessage, setShowAiMessage] = useState(false)

  const closedRFx = procurementRFxList.filter((r) => r.status === 'closed' || r.status === 'evaluation')
  const activeVendors = procurementVendors.filter((v) => v.status === 'active')

  function updateField<K extends keyof typeof form>(key: K, val: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: val }))
  }

  function handleRFxSelect(rfxId: string) {
    updateField('linkedRFxId', rfxId)
    if (rfxId) {
      const rfx = procurementRFxList.find((r) => r.id === rfxId)
      if (rfx) {
        setForm((f) => ({
          ...f,
          linkedRFxId: rfxId,
          title: rfx.title.replace('منافسة ', 'عقد ').replace('طلب عروض أسعار لـ', 'عقد '),
          value: rfx.estimatedValue.toString(),
        }))
        setShowAiMessage(true)
      }
    } else {
      setShowAiMessage(false)
    }
  }

  return (
    <AppLayout>
      <div className="space-y-6">
        <nav className="flex items-center gap-2 text-sm text-gray-500">
          <Link to="/procurement/dashboard" className="hover:text-emerald-600 transition-colors">إدارة المشتريات</Link>
          <span>‹</span>
          <Link to="/procurement/contracts" className="hover:text-emerald-600 transition-colors">العقود</Link>
          <span>‹</span>
          <span className="text-gray-900 font-medium">عقد جديد</span>
        </nav>

        <h1 className="text-2xl font-bold text-gray-900">إنشاء عقد جديد</h1>

        <div className="space-y-6">
          {/* Link to RFx */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-gray-900">ربط بطلب عروض</h2>
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">طلب العروض المرتبط</label>
                <select
                  value={form.linkedRFxId}
                  onChange={(e) => handleRFxSelect(e.target.value)}
                  className="input-field"
                >
                  <option value="">— اختياري —</option>
                  {closedRFx.map((rfx) => (
                    <option key={rfx.id} value={rfx.id}>
                      {rfx.referenceNumber} — {rfx.title}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {showAiMessage && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 flex items-start gap-3">
                <span className="text-xl shrink-0">🤖</span>
                <div>
                  <p className="text-sm font-bold text-emerald-800 mb-1">مساعد العقود الذكي</p>
                  <p className="text-sm text-emerald-700 leading-relaxed">
                    تم توليد مسودة عقد بناءً على كراسة الشروط والعرض الفائز. يرجى مراجعة البيانات وتعديلها حسب الحاجة.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Template selection */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-4">
            <h2 className="text-lg font-bold text-gray-900">نوع العقد</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {templateCards.map((card) => (
                <button
                  key={card.value}
                  type="button"
                  onClick={() => updateField('template', card.value)}
                  className={`rounded-xl border-2 p-4 text-right transition-all ${
                    form.template === card.value
                      ? 'border-emerald-500 bg-emerald-50 ring-1 ring-emerald-500'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-2xl">{card.icon}</span>
                    <p className={`text-sm font-bold ${form.template === card.value ? 'text-emerald-700' : 'text-gray-900'}`}>
                      {card.label}
                    </p>
                  </div>
                  <p className="text-xs leading-relaxed text-gray-500">{card.description}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Contract details */}
          <div className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm space-y-6">
            <h2 className="text-lg font-bold text-gray-900">بيانات العقد</h2>

            <div className="grid gap-6 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-gray-700">عنوان العقد</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={(e) => updateField('title', e.target.value)}
                  placeholder="أدخل عنوان العقد..."
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">الجهة المشترية</label>
                <input type="text" value="الشركة الوطنية للتقنية" readOnly className="input-field bg-gray-50 text-gray-500" />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">المورد</label>
                <select
                  value={form.vendorId}
                  onChange={(e) => updateField('vendorId', e.target.value)}
                  className="input-field"
                >
                  <option value="">— اختر المورد —</option>
                  {activeVendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name} ({v.classification})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">القيمة الإجمالية (ر.س)</label>
                <input
                  type="number"
                  value={form.value}
                  onChange={(e) => updateField('value', e.target.value)}
                  placeholder="0"
                  className="input-field"
                />
                {form.value && (
                  <p className="mt-1 text-xs text-gray-500">{formatCurrency(Number(form.value))}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">جدول الدفعات</label>
                <select
                  value={form.paymentSchedule}
                  onChange={(e) => updateField('paymentSchedule', e.target.value as any)}
                  className="input-field"
                >
                  <option value="milestones">مرتبط بالمراحل</option>
                  <option value="monthly">شهري</option>
                  <option value="quarterly">ربع سنوي</option>
                  <option value="upon_completion">عند الإنجاز</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">تاريخ البداية</label>
                <input
                  type="date"
                  value={form.startDate}
                  onChange={(e) => updateField('startDate', e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-gray-700">تاريخ النهاية</label>
                <input
                  type="date"
                  value={form.endDate}
                  onChange={(e) => updateField('endDate', e.target.value)}
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              className="rounded-lg bg-emerald-600 px-6 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 transition-colors"
            >
              إرسال للمراجعة القانونية
            </button>
            <button
              type="button"
              className="rounded-lg border border-gray-300 px-6 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              حفظ كمسودة
            </button>
          </div>
        </div>
      </div>
    </AppLayout>
  )
}
